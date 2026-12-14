"use client";

import React, { useCallback, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BanknotesIcon,
  Bars3Icon,
  ChevronDownIcon,
  CurrencyDollarIcon,
  HomeIcon,
  SparklesIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { FaucetButton, RainbowKitCustomConnectButton } from "~~/components/scaffold-eth";
import { useOutsideClick } from "~~/hooks/scaffold-eth";

type HeaderMenuLink = {
  label: string;
  href: string;
  icon: React.ReactNode;
  description: string;
};

export const menuLinks: HeaderMenuLink[] = [
  { label: "Overview", href: "/", icon: <HomeIcon className="h-4 w-4" />, description: "Your MHGN gateway overview" },
  { label: "BOP Token", href: "/bop-ui", icon: <CurrencyDollarIcon className="h-4 w-4" />, description: "BOP token tools" },
  { label: "BOP Hoarding V2", href: "/bop-hoarding", icon: <SparklesIcon className="h-4 w-4" />, description: "Positions and funded rewards" },
  { label: "MHGD", href: "/mhgd-ui", icon: <BanknotesIcon className="h-4 w-4" />, description: "MHGD token tools" },
  { label: "DAI Mint", href: "/dai-mint-ui", icon: <BanknotesIcon className="h-4 w-4" />, description: "DAI mint interface" },
  { label: "USDC Mint", href: "/usdc-mint-ui", icon: <BanknotesIcon className="h-4 w-4" />, description: "USDC mint interface" },
  { label: "WBOP", href: "/wbop-ui", icon: <BanknotesIcon className="h-4 w-4" />, description: "Wrapped BOP tools" },
];

export const HeaderMenuLinks = ({ onNavigate }: { onNavigate?: () => void }) => {
  const pathname = usePathname();

  return (
    <>
      {menuLinks.map(({ label, href, icon }) => {
        const isActive = pathname === href;
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive ? "page" : undefined}
              onClick={onNavigate}
              className={`mhgn-nav-link ${isActive ? "active" : ""}`}
            >
              {icon}
              <span>{label}</span>
            </Link>
          </li>
        );
      })}
    </>
  );
};

/** Responsive MHGN site navigation */
export const Header = () => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const burgerMenuRef = useRef<HTMLDivElement>(null);
  useOutsideClick(
    burgerMenuRef,
    useCallback(() => setIsDrawerOpen(false), []),
  );

  return (
    <header className="mhgn-topbar sticky top-0 z-50 w-full">
      <div className="mx-auto flex min-h-[76px] max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-5 lg:px-7">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-12 w-32 shrink-0 items-center sm:h-14 sm:w-40">
            <Link href="/" aria-label="MHGN Hoarding Gateway home" className="relative block h-full w-full">
              <Image alt="MHGN Hoarding Gateway" src="/logo.png" fill priority sizes="(max-width: 640px) 128px, 160px" className="object-contain object-left" />
            </Link>
          </div>

          <nav aria-label="Main navigation" className="hidden xl:block">
            <ul className="flex items-center gap-1">
              <HeaderMenuLinks />
            </ul>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden sm:block">
            <FaucetButton />
          </div>
          <div className="wallet-connect-shell">
            <RainbowKitCustomConnectButton />
          </div>

          <div className="relative xl:hidden" ref={burgerMenuRef}>
            <button
              type="button"
              aria-label={isDrawerOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={isDrawerOpen}
              onClick={() => setIsDrawerOpen(open => !open)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
            >
              {isDrawerOpen ? <XMarkIcon className="h-5 w-5" /> : <Bars3Icon className="h-5 w-5" />}
            </button>
            {isDrawerOpen && (
              <div className="absolute right-0 top-12 z-50 w-[min(88vw,340px)] rounded-2xl border border-violet-200/20 bg-[#201a35] p-3 shadow-2xl">
                <div className="mb-2 flex items-center justify-between px-2 py-1">
                  <div>
                    <p className="m-0 text-xs font-bold uppercase tracking-[0.18em] text-violet-200">MHGN Gateway</p>
                    <p className="m-0 text-xs text-white/55">Explore the ecosystem</p>
                  </div>
                  <ChevronDownIcon className="h-4 w-4 rotate-180 text-white/50" />
                </div>
                <ul className="flex flex-col gap-1" onClick={() => setIsDrawerOpen(false)}>
                  {menuLinks.map(({ label, href, icon, description }) => {
                    const active = usePathname() === href;
                    return (
                      <li key={href}>
                        <Link href={href} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-3 transition ${active ? "bg-violet-200 text-[#241638]" : "text-white hover:bg-white/10"}`}>
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-400/15">{icon}</span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold">{label}</span>
                            <span className={`block text-xs ${active ? "text-violet-900/70" : "text-white/50"}`}>{description}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 border-t border-white/10 pt-3 sm:hidden">
                  <FaucetButton />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="hidden border-t border-white/10 bg-black/10 px-5 py-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-100/65 sm:block xl:hidden">
        Money Hoarders Global Network · Hoarding Gateway
      </div>
    </header>
  );
};
