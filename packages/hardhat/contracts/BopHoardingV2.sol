// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title BopHoardingV2
 * @notice Non-upgradeable BOP staking with funded, time-weighted proportional rewards.
 *
 * Reward periods last seven days. Rewards accrue per staked BOP-second through a
 * global reward-per-token accumulator. A position's share therefore depends on
 * both its size and how long it was staked during the funded period.
 *
 * Positions may return principal after six minutes. A position earns no rewards
 * if principal is withdrawn before six days; its provisional accrual is forfeited
 * back to the unallocated reserve. Matured positions may claim accrued rewards.
 *
 * Funding is accepted from community donations, the immutable company treasury,
 * and explicitly approved game contracts. Funding is not scheduled until the
 * owner starts a period. No fixed APY or reward amount is promised.
 *
 * This contract is a new deployment and does not migrate legacy positions.
 */
contract BopHoardingV2 is Ownable, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant REWARD_PERIOD = 7 days;
    uint256 public constant MIN_EARLY_WITHDRAWAL = 6 minutes;
    uint256 public constant REWARD_MATURITY = 6 days;
    uint256 private constant PRECISION = 1e18;
    uint256 public constant MAX_POSITIONS_PER_PAGE = 25;

    enum FundingSource { CommunityDonation, CompanyContribution, GamingFees }

    address public immutable companyTreasury;
    IERC20 public immutable stakingToken;

    mapping(address => bool) public approvedGamingApps;
    mapping(FundingSource => uint256) public totalFundedBySource;

    struct Position {
        uint128 principal;
        uint64 depositedAt;
        bool withdrawn;
        uint256 rewardPerTokenPaid;
        uint256 accruedRewards;
    }

    mapping(address => Position[]) private _positions;

    uint256 public totalPrincipalLiability;
    uint256 public rewardReserve;
    uint256 public scheduledRewardLiability;
    uint256 public accruedRewardLiability;
    uint256 public totalPositionRewardLiability;
    uint256 public totalDeposited;
    uint256 public totalWithdrawn;
    uint256 public totalRewardsFunded;
    uint256 public totalRewardsPaid;

    uint256 public rewardPerTokenStored;
    uint256 public rewardRate;
    uint256 public lastUpdateTime;
    uint256 public periodFinish;

    event Deposited(address indexed account, uint256 indexed positionId, uint256 amount, uint256 depositedAt);
    event PrincipalWithdrawn(address indexed account, uint256 indexed positionId, uint256 principal, uint256 forfeitedRewards, bool matured);
    event RewardsFunded(address indexed funder, FundingSource indexed source, uint256 amount);
    event GamingAppAuthorizationChanged(address indexed app, bool authorized);
    event RewardPeriodStarted(uint256 indexed startTime, uint256 indexed finishTime, uint256 rewardBudget, uint256 rewardRate);
    event RewardsClaimed(address indexed account, uint256 indexed positionId, uint256 amount);
    event DepositsPaused(address indexed account);
    event DepositsUnpaused(address indexed account);

    error ZeroAddress();
    error ZeroAmount();
    error AmountTooLarge();
    error InvalidPosition();
    error InvalidPage();
    error PositionAlreadyWithdrawn();
    error WithdrawalTooEarly();
    error PositionNotMature();
    error NoRewardsAvailable();
    error UnsupportedTokenBehavior();
    error InsolventAccounting();
    error UnauthorizedFundingSource();
    error NoRewardBudget();
    error RewardBudgetTooSmall();
    error RewardPeriodActive();

    constructor(IERC20 token_, address companyTreasury_) {
        if (address(token_) == address(0) || companyTreasury_ == address(0)) revert ZeroAddress();
        stakingToken = token_;
        companyTreasury = companyTreasury_;
    }

    function deposit(uint256 amount) external whenNotPaused nonReentrant returns (uint256 positionId) {
        if (amount == 0) revert ZeroAmount();
        if (amount > type(uint128).max) revert AmountTooLarge();

        _updateGlobal();

        uint256 beforeBalance = stakingToken.balanceOf(address(this));
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        if (stakingToken.balanceOf(address(this)) - beforeBalance != amount) revert UnsupportedTokenBehavior();

        _positions[msg.sender].push(
            Position({
                principal: uint128(amount),
                depositedAt: uint64(block.timestamp),
                withdrawn: false,
                rewardPerTokenPaid: rewardPerTokenStored,
                accruedRewards: 0
            })
        );
        positionId = _positions[msg.sender].length - 1;

        totalPrincipalLiability += amount;
        totalDeposited += amount;
        _assertSolvent();
        emit Deposited(msg.sender, positionId, amount, block.timestamp);
    }

    function withdrawPrincipal(uint256 positionId) external nonReentrant {
        if (positionId >= _positions[msg.sender].length) revert InvalidPosition();

        Position storage position = _positions[msg.sender][positionId];
        if (position.withdrawn) revert PositionAlreadyWithdrawn();
        if (block.timestamp < uint256(position.depositedAt) + MIN_EARLY_WITHDRAWAL) revert WithdrawalTooEarly();

        _updateGlobal();
        _checkpointPosition(position);

        uint256 principal = uint256(position.principal);
        bool matured = block.timestamp >= uint256(position.depositedAt) + REWARD_MATURITY;
        uint256 forfeited;

        position.withdrawn = true;
        totalPrincipalLiability -= principal;
        totalWithdrawn += principal;

        if (!matured && position.accruedRewards != 0) {
            forfeited = position.accruedRewards;
            position.accruedRewards = 0;
            totalPositionRewardLiability -= forfeited;
            rewardReserve += forfeited;
        }

        stakingToken.safeTransfer(msg.sender, principal);
        _assertSolvent();
        emit PrincipalWithdrawn(msg.sender, positionId, principal, forfeited, matured);
    }

    function claimRewards(uint256 positionId) external nonReentrant {
        if (positionId >= _positions[msg.sender].length) revert InvalidPosition();

        Position storage position = _positions[msg.sender][positionId];
        if (block.timestamp < uint256(position.depositedAt) + REWARD_MATURITY) revert PositionNotMature();

        _updateGlobal();
        if (!position.withdrawn) _checkpointPosition(position);

        uint256 amount = position.accruedRewards;
        if (amount == 0) revert NoRewardsAvailable();

        position.accruedRewards = 0;
        totalPositionRewardLiability -= amount;
        totalRewardsPaid += amount;

        stakingToken.safeTransfer(msg.sender, amount);
        _assertSolvent();
        emit RewardsClaimed(msg.sender, positionId, amount);
    }

    function donateCommunityRewards(uint256 amount) external nonReentrant {
        _fundRewards(amount, FundingSource.CommunityDonation);
    }

    function donateCompanyRewards(uint256 amount) external nonReentrant {
        if (msg.sender != companyTreasury) revert UnauthorizedFundingSource();
        _fundRewards(amount, FundingSource.CompanyContribution);
    }

    function fundFromGaming(uint256 amount) external nonReentrant {
        if (!approvedGamingApps[msg.sender]) revert UnauthorizedFundingSource();
        _fundRewards(amount, FundingSource.GamingFees);
    }

    function setGamingApp(address app, bool authorized) external onlyOwner {
        if (app == address(0)) revert ZeroAddress();
        approvedGamingApps[app] = authorized;
        emit GamingAppAuthorizationChanged(app, authorized);
    }

    function startRewardPeriod() external onlyOwner {
        if (block.timestamp < periodFinish) revert RewardPeriodActive();
        _updateGlobal();

        uint256 budget = rewardReserve + scheduledRewardLiability;
        if (budget == 0) revert NoRewardBudget();
        uint256 nextRate = budget / REWARD_PERIOD;
        if (nextRate == 0) revert RewardBudgetTooSmall();

        rewardReserve = 0;
        scheduledRewardLiability = budget;
        rewardRate = nextRate;
        lastUpdateTime = block.timestamp;
        periodFinish = block.timestamp + REWARD_PERIOD;

        _assertSolvent();
        emit RewardPeriodStarted(block.timestamp, periodFinish, budget, nextRate);
    }

    function positionCount(address account) external view returns (uint256) {
        return _positions[account].length;
    }

    function positionOf(address account, uint256 positionId) external view returns (Position memory) {
        if (positionId >= _positions[account].length) revert InvalidPosition();
        return _positions[account][positionId];
    }

    function positionsOf(address account, uint256 offset, uint256 limit) external view returns (Position[] memory page) {
        uint256 count = _positions[account].length;
        if (limit == 0 || limit > MAX_POSITIONS_PER_PAGE || offset > count) revert InvalidPage();
        uint256 end = offset + limit;
        if (end > count) end = count;
        page = new Position[](end - offset);
        for (uint256 i = offset; i < end; i++) {
            page[i - offset] = _positions[account][i];
        }
    }

    function previewRewards(address account, uint256 offset, uint256 limit) external view returns (uint256[] memory rewards) {
        uint256 count = _positions[account].length;
        if (limit == 0 || limit > MAX_POSITIONS_PER_PAGE || offset > count) revert InvalidPage();
        uint256 end = offset + limit;
        if (end > count) end = count;
        rewards = new uint256[](end - offset);
        uint256 currentRPT = rewardPerToken();
        for (uint256 i = offset; i < end; i++) {
            Position storage position = _positions[account][i];
            if (block.timestamp < uint256(position.depositedAt) + REWARD_MATURITY) continue;
            uint256 amount = position.accruedRewards;
            if (!position.withdrawn && currentRPT > position.rewardPerTokenPaid) {
                amount += (uint256(position.principal) * (currentRPT - position.rewardPerTokenPaid)) / PRECISION;
            }
            rewards[i - offset] = amount;
        }
    }

    function rewardPerToken() public view returns (uint256) {
        if (totalPrincipalLiability == 0) return rewardPerTokenStored;
        uint256 applicable = block.timestamp < periodFinish ? block.timestamp : periodFinish;
        if (applicable <= lastUpdateTime) return rewardPerTokenStored;
        uint256 emitted = (applicable - lastUpdateTime) * rewardRate;
        return rewardPerTokenStored + (emitted * PRECISION) / totalPrincipalLiability;
    }

    function previewReward(address account, uint256 positionId) external view returns (uint256) {
        if (positionId >= _positions[account].length) revert InvalidPosition();
        Position memory position = _positions[account][positionId];
        if (block.timestamp < uint256(position.depositedAt) + REWARD_MATURITY) return 0;
        if (position.withdrawn) return position.accruedRewards;
        uint256 currentRPT = rewardPerToken();
        uint256 newlyAccrued = (uint256(position.principal) * (currentRPT - position.rewardPerTokenPaid)) / PRECISION;
        return position.accruedRewards + newlyAccrued;
    }

    function periodEnd() external view returns (uint256) {
        return periodFinish;
    }

    function accountedLiabilities() public view returns (uint256) {
        return totalPrincipalLiability + rewardReserve + scheduledRewardLiability
            + accruedRewardLiability + totalPositionRewardLiability;
    }

    function pauseDeposits() external onlyOwner {
        _pause();
        emit DepositsPaused(msg.sender);
    }

    function unpauseDeposits() external onlyOwner {
        _unpause();
        emit DepositsUnpaused(msg.sender);
    }

    function _fundRewards(uint256 amount, FundingSource source) private {
        if (amount == 0) revert ZeroAmount();
        uint256 beforeBalance = stakingToken.balanceOf(address(this));
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        if (stakingToken.balanceOf(address(this)) - beforeBalance != amount) revert UnsupportedTokenBehavior();

        rewardReserve += amount;
        totalRewardsFunded += amount;
        totalFundedBySource[source] += amount;
        _assertSolvent();
        emit RewardsFunded(msg.sender, source, amount);
    }

    function _updateGlobal() private {
        uint256 applicable = block.timestamp < periodFinish ? block.timestamp : periodFinish;
        if (applicable <= lastUpdateTime) return;

        uint256 emitted = (applicable - lastUpdateTime) * rewardRate;
        lastUpdateTime = applicable;
        if (emitted == 0) return;

        scheduledRewardLiability -= emitted;
        if (totalPrincipalLiability == 0) {
            rewardReserve += emitted;
        } else {
            rewardPerTokenStored += (emitted * PRECISION) / totalPrincipalLiability;
            accruedRewardLiability += emitted;
        }
    }

    function _checkpointPosition(Position storage position) private {
        uint256 currentRPT = rewardPerTokenStored;
        if (currentRPT > position.rewardPerTokenPaid) {
            uint256 earned = (uint256(position.principal) * (currentRPT - position.rewardPerTokenPaid)) / PRECISION;
            if (earned != 0) {
                accruedRewardLiability -= earned;
                totalPositionRewardLiability += earned;
                position.accruedRewards += earned;
            }
            position.rewardPerTokenPaid = currentRPT;
        }
    }

    function _assertSolvent() private view {
        if (stakingToken.balanceOf(address(this)) < accountedLiabilities()) revert InsolventAccounting();
    }
}
