"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Lock, LogIn, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/shared/BrandLogo";

export function LandingHeader() {
  const [signInOpen, setSignInOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 border-b border-[#E8D8C3]/90 bg-[#F8F0E3]/92 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <BrandLogo href="/" />

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#5C5952]"
          >
            <Link
              href="/request-input"
              className="hover:text-[#B9512D] transition-colors"
            >
              Create
            </Link>
            <Link
              href="/dashboard"
              className="hover:text-[#B9512D] transition-colors"
            >
              Workspace
            </Link>
            <a
              href="#section-cards"
              className="hover:text-[#B9512D] transition-colors"
            >
              How It Works
            </a>
          </nav>

          {/* Right Actions: Sign-in Icon + Get Started CTA */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSignInOpen(true)}
              aria-label="Sign in"
              title="Sign in"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8D8C3] bg-[#FFFDF9] text-[#292A27] hover:border-[#B9512D] hover:text-[#B9512D] transition-colors cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
            </button>

            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-5 py-2 text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-all"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8D8C3] bg-[#FFFDF9] text-[#292A27] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E8D8C3] bg-[#FFFDF9] px-4 py-4 space-y-2.5">
            <Link
              href="/request-input"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-semibold text-[#292A27] hover:bg-[#F3E8D7]"
            >
              Create
            </Link>
            <Link
              href="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-semibold text-[#292A27] hover:bg-[#F3E8D7]"
            >
              Workspace
            </Link>
            <Link
              href="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#B9512D] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9]"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </header>

      {/* Honest Sign-in / Session Mode Modal */}
      {signInOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signin-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#292A27]/45 backdrop-blur-xs p-4"
          onClick={() => setSignInOpen(false)}
        >
          <div
            className="card-warm w-full max-w-md rounded-3xl p-6 sm:p-7 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FCE9E4] text-[#B9512D]">
                  <LogIn className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="signin-dialog-title"
                    className="text-lg font-bold text-[#292A27]"
                  >
                    Sign in to BriefReady
                  </h2>
                  <p className="text-xs text-[#5C5952]">
                    No account required yet
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSignInOpen(false)}
                aria-label="Close sign in dialog"
                className="rounded-full p-1.5 text-[#5C5952] hover:bg-[#F3E8D7] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#E8D8C3] bg-[#F8F0E3]/75 p-4 text-xs sm:text-sm text-[#5C5952] leading-relaxed flex items-start gap-2.5">
              <Lock className="h-4 w-4 text-[#2B6649] shrink-0 mt-0.5" />
              <p>
                BriefReady currently runs privately in your browser session with
                no sign-up wall or server storage. Jump straight into your
                workspace or create a brief now.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <Link
                href="/request-input"
                onClick={() => setSignInOpen(false)}
                className="inline-flex items-center rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-4 py-2 text-xs sm:text-sm font-semibold text-[#292A27] hover:bg-[#F3E8D7]"
              >
                Create Request
              </Link>
              <Link
                href="/dashboard"
                onClick={() => setSignInOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#B9512D] px-5 py-2 text-xs sm:text-sm font-semibold text-[#FFFDF9] hover:bg-[#A04222]"
              >
                Open Workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
