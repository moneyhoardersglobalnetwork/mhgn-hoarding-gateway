// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title BopHoardingV2
 * @notice Non-upgradeable, per-deposit BOP hoarding with funded-only rewards.
 *
 * Each deposit is independent. Principal is withdrawable after 6 minutes.
 * Positions withdrawn before 6 days earn no reward. Positions withdrawn after
 * 6 days are eligible for simple, non-compounding 6% APR, capped at 365 days.
 * Reward credits are capped to the unallocated funded reserve at withdrawal.
 * Allocation remains first-come-first-served in this version; no unfunded
 * reward debt is created. Funding sources are attributed on-chain.
 *
 * Deploy a fresh instance with the verified BOP token address. Do not migrate
 * old positions automatically. This contract is unaudited until independently
 * reviewed against the exact release commit and deployment configuration.
 */
contract BopHoardingV2 is Ownable, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant BASIS_POINTS = 10_000;
    uint256 public constant REWARD_RATE_BPS = 600;
    uint256 public constant SECONDS_PER_YEAR = 365 days;
    uint256 public constant MAX_REWARD_DURATION = 365 days;
    uint256 public constant MIN_EARLY_WITHDRAWAL = 6 minutes;
    uint256 public constant REWARD_MATURITY = 6 days;

    enum FundingSource { CommunityDonation, CompanyContribution, GamingFees }
    address public immutable companyTreasury;
    mapping(address => bool) public approvedGamingApps;
    mapping(FundingSource => uint256) public totalFundedBySource;

    IERC20 public immutable stakingToken;

    struct Position {
        uint128 principal;
        uint64 depositedAt;
        bool withdrawn;
    }

    mapping(address => Position[]) private _positions;
    mapping(address => uint256) public claimableRewards;

    uint256 public totalPrincipalLiability;
    uint256 public rewardReserve;
    uint256 public totalRewardCredits;
    uint256 public totalDeposited;
    uint256 public totalWithdrawn;
    uint256 public totalRewardsFunded;
    uint256 public totalRewardsPaid;

    event Deposited(address indexed account, uint256 indexed positionId, uint256 amount, uint256 depositedAt);
    event PrincipalWithdrawn(address indexed account, uint256 indexed positionId, uint256 principal, uint256 rewardCredited, bool matured);
    event RewardsFunded(address indexed funder, FundingSource indexed source, uint256 amount);
    event GamingAppAuthorizationChanged(address indexed app, bool authorized);
    event RewardsClaimed(address indexed account, uint256 amount);
    event DepositsPaused(address indexed account);
    event DepositsUnpaused(address indexed account);

    error ZeroAddress();
    error ZeroAmount();
    error AmountTooLarge();
    error InvalidPosition();
    error PositionAlreadyWithdrawn();
    error WithdrawalTooEarly();
    error NoRewardsAvailable();
    error UnsupportedTokenBehavior();
    error InsolventAccounting();
    error UnauthorizedFundingSource();

    constructor(IERC20 token_, address companyTreasury_) {
        if (address(token_) == address(0) || companyTreasury_ == address(0)) revert ZeroAddress();
        stakingToken = token_;
        companyTreasury = companyTreasury_;
    }

    function deposit(uint256 amount) external whenNotPaused nonReentrant returns (uint256 positionId) {
        if (amount == 0) revert ZeroAmount();
        if (amount > type(uint128).max) revert AmountTooLarge();

        uint256 beforeBalance = stakingToken.balanceOf(address(this));
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        uint256 received = stakingToken.balanceOf(address(this)) - beforeBalance;
        if (received != amount) revert UnsupportedTokenBehavior();

        _positions[msg.sender].push(
            Position({principal: uint128(amount), depositedAt: uint64(block.timestamp), withdrawn: false})
        );
        positionId = _positions[msg.sender].length - 1;

        totalPrincipalLiability += amount;
        totalDeposited += amount;
        _assertSolvent();

        emit Deposited(msg.sender, positionId, amount, block.timestamp);
    }

    /// @notice Principal withdrawal is never paused. Early withdrawal forfeits rewards.
    function withdrawPrincipal(uint256 positionId) external nonReentrant {
        if (positionId >= _positions[msg.sender].length) revert InvalidPosition();

        Position storage position = _positions[msg.sender][positionId];
        if (position.withdrawn) revert PositionAlreadyWithdrawn();
        if (block.timestamp < uint256(position.depositedAt) + MIN_EARLY_WITHDRAWAL) {
            revert WithdrawalTooEarly();
        }

        uint256 principal = uint256(position.principal);
        bool matured = block.timestamp >= uint256(position.depositedAt) + REWARD_MATURITY;
        uint256 rewardCredit;

        position.withdrawn = true;
        totalPrincipalLiability -= principal;
        totalWithdrawn += principal;

        if (matured) {
            uint256 elapsed = block.timestamp - uint256(position.depositedAt);
            if (elapsed > MAX_REWARD_DURATION) elapsed = MAX_REWARD_DURATION;

            uint256 calculatedReward =
                (principal * REWARD_RATE_BPS * elapsed) / (BASIS_POINTS * SECONDS_PER_YEAR);

            // Never create an unfunded reward obligation. Allocation is first-come-first-served.
            rewardCredit = calculatedReward < rewardReserve ? calculatedReward : rewardReserve;
            if (rewardCredit != 0) {
                rewardReserve -= rewardCredit;
                totalRewardCredits += rewardCredit;
                claimableRewards[msg.sender] += rewardCredit;
            }
        }

        stakingToken.safeTransfer(msg.sender, principal);
        _assertSolvent();

        emit PrincipalWithdrawn(msg.sender, positionId, principal, rewardCredit, matured);
    }

    function claimRewards() external nonReentrant {
        uint256 amount = claimableRewards[msg.sender];
        if (amount == 0) revert NoRewardsAvailable();

        claimableRewards[msg.sender] = 0;
        totalRewardCredits -= amount;
        totalRewardsPaid += amount;

        stakingToken.safeTransfer(msg.sender, amount);
        _assertSolvent();

        emit RewardsClaimed(msg.sender, amount);
    }

    /// @notice Anyone may make a voluntary community reward donation.
    function donateCommunityRewards(uint256 amount) external nonReentrant {
        _fundRewards(amount, FundingSource.CommunityDonation);
    }

    /// @notice Only the designated company treasury may contribute company funds.
    function donateCompanyRewards(uint256 amount) external nonReentrant {
        if (msg.sender != companyTreasury) revert UnauthorizedFundingSource();
        _fundRewards(amount, FundingSource.CompanyContribution);
    }

    /// @notice Only owner-approved game contracts may remit their BOP fee share.
    function fundFromGaming(uint256 amount) external nonReentrant {
        if (!approvedGamingApps[msg.sender]) revert UnauthorizedFundingSource();
        _fundRewards(amount, FundingSource.GamingFees);
    }

    /// @notice Owner manages which game contracts may fund this reserve.
    function setGamingApp(address app, bool authorized) external onlyOwner {
        if (app == address(0)) revert ZeroAddress();
        approvedGamingApps[app] = authorized;
        emit GamingAppAuthorizationChanged(app, authorized);
    }

    function _fundRewards(uint256 amount, FundingSource source) private {
        if (amount == 0) revert ZeroAmount();
        uint256 beforeBalance = stakingToken.balanceOf(address(this));
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        uint256 received = stakingToken.balanceOf(address(this)) - beforeBalance;
        if (received != amount) revert UnsupportedTokenBehavior();
        rewardReserve += amount;
        totalRewardsFunded += amount;
        totalFundedBySource[source] += amount;
        _assertSolvent();
        emit RewardsFunded(msg.sender, source, amount);
    }

    function positionCount(address account) external view returns (uint256) {
        return _positions[account].length;
    }

    function positionOf(address account, uint256 positionId) external view returns (Position memory) {
        if (positionId >= _positions[account].length) revert InvalidPosition();
        return _positions[account][positionId];
    }

    /// @notice Estimate funded reward credit available if this position is withdrawn now.
    function previewReward(address account, uint256 positionId) external view returns (uint256) {
        if (positionId >= _positions[account].length) revert InvalidPosition();

        Position memory position = _positions[account][positionId];
        if (position.withdrawn || block.timestamp < uint256(position.depositedAt) + REWARD_MATURITY) {
            return 0;
        }

        uint256 elapsed = block.timestamp - uint256(position.depositedAt);
        if (elapsed > MAX_REWARD_DURATION) elapsed = MAX_REWARD_DURATION;

        uint256 calculated =
            (uint256(position.principal) * REWARD_RATE_BPS * elapsed) / (BASIS_POINTS * SECONDS_PER_YEAR);
        return calculated < rewardReserve ? calculated : rewardReserve;
    }

    function accountedLiabilities() public view returns (uint256) {
        return totalPrincipalLiability + rewardReserve + totalRewardCredits;
    }

    /// @notice Pauses new deposits only; withdrawals and claims remain available.
    function pauseDeposits() external onlyOwner {
        _pause();
        emit DepositsPaused(msg.sender);
    }

    function unpauseDeposits() external onlyOwner {
        _unpause();
        emit DepositsUnpaused(msg.sender);
    }

    function _assertSolvent() private view {
        if (stakingToken.balanceOf(address(this)) < accountedLiabilities()) {
            revert InsolventAccounting();
        }
    }
}
