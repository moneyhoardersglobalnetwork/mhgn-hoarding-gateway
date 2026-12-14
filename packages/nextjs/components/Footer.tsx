import React from "react";
import Link from "next/link";
import { hardhat } from "viem/chains";
import { CurrencyDollarIcon, MagnifyingGlassIcon, HeartIcon } from "@heroicons/react/24/outline";
import { SwitchTheme } from "~~/components/SwitchTheme";
import { Faucet } from "~~/components/scaffold-eth";
import { useTargetNetwork } from "~~/hooks/scaffold-eth/useTargetNetwork";
import { useGlobalState } from "~~/services/store/store";

/** Site footer */
export const Footer = () => {
  const nativeCurrencyPrice = useGlobalState(state => state.nativeCurrencyPrice);
  const { targetNetwork } = useTargetNetwork();
  const isLocalNetwork = targetNetwork.id === hardhat.id;

  return (
    <footer className="relative mt-16 border-t border-violet-200/70 bg-[#1e1b32] text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="m-0 text-sm font-bold tracking-wide text-white">MHGN Hoarding Gateway</p>
          <p className="m-0 mt-1 text-xs text-violet-100/55">A Money Hoarders Global Network ecosystem product.</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-violet-100/70">
          <a href="https://github.com/moneyhoardersglobalnetwork/mhgn-hoarding-gateway" target="_blank" rel="noreferrer" className="hover:text-white">GitHub</a>
          <a href="https://moneyhoardersglobal.net" target="_blank" rel="noreferrer" className="hover:text-white">MHGN Website</a>
          <a href="https://t.me/joinchat/KByvmRe5wkR-8F_zz6AjpA" target="_blank" rel="noreferrer" className="hover:text-white">Support</a>
          <span className="text-violet-100/30">·</span>
          <span>Built with <HeartIcon className="inline h-3.5 w-3.5 text-fuchsia-300" /> by MHGN Core Devs</span>
        </div>
      </div>

      <div className="pointer-events-none fixed bottom-3 left-3 right-3 z-40 flex items-end justify-between">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {nativeCurrencyPrice > 0 && (
            <div className="flex items-center gap-1 rounded-full border border-white/15 bg-[#242039]/95 px-3 py-2 text-xs font-medium text-white shadow-lg backdrop-blur">
              <CurrencyDollarIcon className="h-4 w-4 text-violet-200" />
              <span>{nativeCurrencyPrice.toFixed(2)}</span>
            </div>
          )}
          {isLocalNetwork && (
            <>
              <Faucet />
              <Link href="/blockexplorer" className="btn btn-primary btn-sm gap-1">
                <MagnifyingGlassIcon className="h-4 w-4" />
                <span>Explorer</span>
              </Link>
            </>
          )}
        </div>
        <div className="pointer-events-auto rounded-full border border-violet-200/30 bg-white/90 p-1 shadow-lg">
          <SwitchTheme />
        </div>
      </div>
    </footer>
  );
};
