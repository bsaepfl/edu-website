"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { BSA_LOGO_PATH } from "./bsa-logo-path";

const navLinks = [
  { href: "/", label: "Modules", external: false },
  { href: "https://www.bsaepfl.ch", label: "BSA Website", external: true },
];

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 flex justify-center px-4 pt-4">
      <nav
        className={`
          relative w-full max-w-3xl rounded-full
          flex items-center justify-between
          transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]
          ${
            isScrolled
              ? "px-2.5 py-2 md:pl-3 md:pr-2 bg-[#152237]/85 backdrop-blur-md border border-zinc-700/60 shadow-[0_8px_32px_-8px_rgba(0,0,0,0.5)]"
              : "px-3 py-2.5 md:pl-4 md:pr-2.5 bg-[#152237]/70 backdrop-blur-sm border border-zinc-800/80"
          }
        `}
      >
        {/* Logo + wordmark */}
        <Link
          href="/"
          aria-label="BSA Education - home"
          className="group/logo relative flex items-center gap-2.5 pl-1.5 pr-2 py-1 rounded-full text-zinc-50 text-base font-medium tracking-wide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-300/60"
        >
          <span className="relative inline-flex items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full blur-lg opacity-0 group-hover/logo:opacity-60 transition-opacity duration-300"
              style={{
                background:
                  "radial-gradient(circle, rgba(0,255,170,0.5) 0%, rgba(77,156,255,0.3) 50%, transparent 70%)",
              }}
            />
            <svg
              viewBox="20 20 160 175"
              className="relative w-8 h-8 md:w-9 md:h-9 shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover/logo:rotate-[8deg]"
              fill="none"
              aria-hidden="true"
            >
              <path d={BSA_LOGO_PATH} fill="#fafafa" fillRule="evenodd" />
            </svg>
          </span>
          <span className="hidden sm:inline text-sm">
            BSA<span className="text-zinc-400"> Education</span>
          </span>
        </Link>

        {/* Links */}
        <div className="flex items-center gap-0.5">
          {navLinks.map((link) =>
            link.external ? (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="
                  ml-2 inline-flex items-center gap-1.5
                  text-zinc-950 bg-zinc-50 text-[13px] font-medium tracking-wide
                  rounded-full px-4 py-1.5
                  shadow-[0_1px_0_0_rgba(255,255,255,0.6)_inset,0_-1px_0_0_rgba(0,0,0,0.08)_inset]
                  hover:bg-white hover:shadow-[0_4px_16px_-4px_rgba(255,255,255,0.3)]
                  active:scale-[0.97]
                  transition-all duration-200
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-300/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#152237]
                "
              >
                {link.label}
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                  <path d="M2 8L8 2M8 2H3.5M8 2V6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            ) : (
              <Link
                key={link.href}
                href={link.href}
                className="relative px-3 py-1.5 rounded-full text-[13px] tracking-wide text-zinc-400 hover:text-zinc-50 hover:bg-white/5 transition-colors duration-200"
              >
                {link.label}
              </Link>
            )
          )}
        </div>
      </nav>
    </header>
  );
}
