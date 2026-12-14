"use client";

import Link from "next/link";
import type { NextPage } from "next";
import { formatEther, formatUnits } from "ethers";
import { useAccount } from "wagmi";
import {
  ArrowRightIcon,
  ArrowTopRightOnSquareIcon,
  BanknotesIcon,
  CircleStackIcon,
  CommandLineIcon,
  CurrencyDollarIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { Address } from "~~/components/scaffold-eth";
import { useScaffoldReadContract } from "~~/hooks/scaffold-eth";

const Home: NextPage = () => {
  const { address: connectedAddress, isConnected } = useAccount();

  const { data: bopTokenSymbol } = useScaffoldReadContract({ contractName: "BopToken", functionName: "symbol" });
  const { data: bopTokenBalance } = useScaffoldReadContract({ contractName: "BopToken", functionName: "balanceOf", args: [connectedAddress] });
  const { data: mhgdTokenSymbol } = useScaffoldReadContract({ contractName: "MhgdToken", functionName: "symbol" });
  const { data: mhgdTokenBalance } = useScaffoldReadContract({ contractName: "MhgdToken", functionName: "balanceOf", args: [connectedAddress] });
  const { data: daiTokenSymbol } = useScaffoldReadContract({ contractName: "DaiToken", functionName: "symbol" });
  const { data: daiTokenBalance } = useScaffoldReadContract({ contractName: "DaiToken", functionName: "balanceOf", args: [connectedAddress] });
  const { data: wbopTokenSymbol } = useScaffoldReadContract({ contractName: "WBOP", functionName: "symbol" });
  const { data: wbopTokenBalance } = useScaffoldReadContract({ contractName: "WBOP", functionName: "balanceOf", args: [connectedAddress] });
  const { data: usdcTokenBalance } = useScaffoldReadContract({ contractName: "IERC20", functionName: "balanceOf", args: [connectedAddress] });

  const assets = [
    { name: bopTokenSymbol || "BOP", value: Number.parseFloat(formatEther(bopTokenBalance || 0n)).toLocaleString(undefined, { maximumFractionDigits: 4 }), color: "from-violet-500 to-fuchsia-500" },
    { name: wbopTokenSymbol || "WBOP", value: Number.parseFloat(formatEther(wbopTokenBalance || 0n)).toLocaleString(undefined, { maximumFractionDigits: 4 }), color: "from-indigo-500 to-blue-500" },
    { name: mhgdTokenSymbol || "MHGD", value: Number.parseFloat(formatEther(mhgdTokenBalance || 0n)).toLocaleString(undefined, { maximumFractionDigits: 4 }), color: "from-cyan-500 to-teal-500" },
    { name: daiTokenSymbol || "DAI", value: Number.parseFloat(formatEther(daiTokenBalance || 0n)).toLocaleString(undefined, { maximumFractionDigits: 4 }), color: "from-amber-500 to-orange-500" },
    { name: "USDC", value: Number.parseFloat(formatUnits(usdcTokenBalance || 0n, 6)).toLocaleString(undefined, { maximumFractionDigits: 4 }), color: "from-blue-500 to-sky-400" },
  ];

  const products = [
    { title: "BOP Hoarding V2", description: "Manage individual BOP positions and participate in funded reward periods.", href: "/bop-hoarding", icon: <SparklesIcon className="h-6 w-6" />, tag: "Featured" },
    { title: "BOP Token", description: "Explore BOP token tools and ecosystem utilities.", href: "/bop-ui", icon: <CurrencyDollarIcon className="h-6 w-6" /> },
    { title: "MHGD", description: "Access MHGD token functionality from one place.", href: "/mhgd-ui", icon: <BanknotesIcon className="h-6 w-6" /> },
    { title: "Mint & bridge tools", description: "Open DAI, USDC and cross-chain hoarding experiences.", href: "/usdc-cross-chain-hoarding-amoy", icon: <CircleStackIcon className="h-6 w-6" /> },
    { title: "Wrapped BOP", description: "Explore wrapped BOP token tools.", href: "/wbop-ui", icon: <CommandLineIcon className="h-6 w-6" /> },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-7 sm:px-6 lg:px-8 lg:pt-10">
      <section className="mhgn-panel-dark relative overflow-hidden p-6 sm:p-9 lg:p-11">
        <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-fuchsia-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-36 left-1/3 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-200/20 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-violet-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
              Money Hoarders Global Network
            </div>
            <h1 className="max-w-3xl text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">The MHGN Hoarding Gateway</h1>
            <p className="mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
              One connected hub for BOP, MHGD, hoarding, and the tools powering the Money Hoarders Global Network ecosystem.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/bop-hoarding" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-300 to-fuchsia-300 px-5 py-3 text-sm font-bold text-[#241638] shadow-lg shadow-fuchsia-950/30 hover:-translate-y-0.5">
                Explore BOP Hoarding V2 <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link href="/bop-ui" className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">
                BOP token tools
              </Link>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm sm:p-6">
            <p className="m-0 text-xs font-semibold uppercase tracking-[0.18em] text-violet-200">Wallet connection</p>
            <div className="mt-3 text-lg font-bold text-white">{isConnected ? "Wallet connected" : "Connect to get started"}</div>
            <div className="mt-2 text-sm text-slate-300">
              {isConnected ? <Address address={connectedAddress} /> : "Connect a wallet to view supported token balances and use on-chain tools."}
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
              <span>Network and contract status</span>
              <span className="rounded-full bg-amber-300/15 px-2.5 py-1 font-semibold text-amber-200">Verify before transactions</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="m-0 text-xs font-bold uppercase tracking-[0.2em] text-violet-600">Your wallet</p>
            <h2 className="m-0 mt-1 text-2xl font-extrabold text-slate-900">Ecosystem assets</h2>
          </div>
          <p className="m-0 text-xs text-slate-500">{isConnected ? "Balances for the connected wallet" : "Connect your wallet to load balances"}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {assets.map((asset, index) => (
            <div key={asset.name} className="mhgn-panel overflow-hidden p-4">
              <div className={`mb-4 h-1.5 w-12 rounded-full bg-gradient-to-r ${asset.color}`} />
              <p className="m-0 text-xs font-semibold uppercase tracking-wider text-slate-500">{asset.name}</p>
              <p className="m-0 mt-2 break-all text-xl font-extrabold tabular-nums text-slate-900">{isConnected ? asset.value : "—"}</p>
              <p className="m-0 mt-1 text-[11px] text-slate-400">Wallet balance</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <div className="mb-4">
          <p className="m-0 text-xs font-bold uppercase tracking-[0.2em] text-violet-600">Explore the platform</p>
          <h2 className="m-0 mt-1 text-2xl font-extrabold text-slate-900">Gateway applications</h2>
          <p className="m-0 mt-2 max-w-2xl text-sm text-slate-500">Choose a product below. Each workspace has its own tools, information, and transaction flows.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {products.map(product => (
            <Link key={product.href} href={product.href} className="mhgn-panel group flex min-h-[190px] flex-col p-5 hover:-translate-y-1 hover:border-violet-300 hover:shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700">{product.icon}</span>
                {product.tag && <span className="rounded-full bg-fuchsia-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-fuchsia-700">{product.tag}</span>}
                <ArrowTopRightOnSquareIcon className="h-4 w-4 text-slate-300 transition group-hover:text-violet-600" />
              </div>
              <h3 className="mb-1 mt-5 text-lg font-bold text-slate-900">{product.title}</h3>
              <p className="m-0 text-sm text-slate-500">{product.description}</p>
              <span className="mt-auto pt-4 text-xs font-bold text-violet-700">Open workspace <ArrowRightIcon className="ml-1 inline h-3.5 w-3.5" /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50 to-fuchsia-50 p-5 sm:flex sm:items-center sm:justify-between sm:gap-5">
        <div>
          <p className="m-0 text-sm font-bold text-slate-800">Need contract-level visibility?</p>
          <p className="m-0 mt-1 text-xs text-slate-500">Developer tools are available separately from the everyday product experience.</p>
        </div>
        <Link href="/debug" className="mt-3 inline-flex shrink-0 items-center gap-2 rounded-full border border-violet-200 bg-white px-4 py-2.5 text-xs font-bold text-violet-800 hover:bg-violet-100 sm:mt-0">
          Open contract tools <CommandLineIcon className="h-4 w-4" />
        </Link>
      </section>
    </main>
  );
};

export default Home;
