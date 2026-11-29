"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LifeBuoy, Menu, UserRound, X } from "lucide-react";
import { ThemeRow } from "./ThemeToggle";
import { signOutAction } from "@/app/(auth)/actions";
import type { HeaderAccount } from "./Header";

const links = [
  { href: "/shop", label: "Shop" },
  { href: "/collections", label: "Collections" },
  { href: "/our-story", label: "Our story" },
];

export default function MobileNav({ account }: { account: HeaderAccount }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);

    const button = menuButton.current;
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      button?.focus();
    };
  }, [open]);

  function trapTab(event: React.KeyboardEvent) {
    if (event.key !== "Tab") return;
    const items = panel.current?.querySelectorAll<HTMLElement>(
      "a[href], button:not([disabled])",
    );
    if (!items?.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const close = () => setOpen(false);

  const drawer = (
    <div
      className={`fixed inset-0 z-[60] ${open ? "" : "pointer-events-none"}`}
      inert={!open}
    >
      <div
        aria-hidden
        onClick={close}
        className={`absolute inset-0 bg-black/30 transition-opacity duration-300 motion-reduce:transition-none ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        onKeyDown={trapTab}
        style={{ "--glass-radius": "0 28px 28px 0" } as React.CSSProperties}
        className={`glass glass-drawer absolute left-0 top-0 flex h-full w-[min(88vw,380px)] flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] transition-transform duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex shrink-0 justify-end">
          <button
            ref={closeButton}
            type="button"
            aria-label="Close menu"
            onClick={close}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-ink/5 hover:bg-ink/10"
          >
            <X size={22} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <nav aria-label="Main" className="mt-6">
            <ul className="divide-y divide-ink/10">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={close}
                    className="block py-5 text-3xl tracking-tight"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="border-t border-ink/10 py-4" role="group" aria-label="Account">
            {!account ? (
              <>
                <Link
                  href="/login"
                  onClick={close}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-ink/5 px-5 text-sm font-semibold hover:bg-ink/10"
                >
                  <UserRound size={18} aria-hidden />
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={close}
                  className="mt-2 block min-h-11 text-center text-sm leading-[44px] underline underline-offset-4"
                >
                  New here? Create an account
                </Link>
              </>
            ) : (
              <>
                <p className="mb-3 truncate text-sm text-ink-soft">
                  {account.name || account.email}
                </p>
                <Link
                  href={
                    account.role === "customer"
                      ? "/account"
                      : account.role === "seller"
                        ? "/seller"
                        : "/admin"
                  }
                  onClick={close}
                  className="flex min-h-11 w-full items-center justify-center rounded-full bg-ink/5 px-5 text-sm font-semibold hover:bg-ink/10"
                >
                  {account.role === "customer"
                    ? "My account"
                    : account.role === "seller"
                      ? "Seller dashboard"
                      : "Admin dashboard"}
                </Link>
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="mt-1 min-h-11 w-full rounded-full px-5 text-sm font-semibold underline underline-offset-4 hover:bg-ink/5"
                  >
                    Sign out
                  </button>
                </form>
              </>
            )}
          </div>

          <div className="border-t border-ink/10 pt-2">
            <ThemeRow />
          </div>
        </div>

        <div className="mt-auto shrink-0 pt-4">
          <p className="text-sm text-ink-soft">
            Questions about an order, sizing or a return? We&rsquo;re here to help.
          </p>
          <Link
            href="/support"
            onClick={close}
            className="btn-primary mt-4 flex min-h-14 items-center justify-center gap-2 rounded-full text-lg font-semibold"
          >
            <LifeBuoy size={20} aria-hidden />
            Contact support
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        ref={menuButton}
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="glass-press flex h-11 w-11 items-center justify-center rounded-full hover:bg-ink/5 md:hidden"
      >
        <Menu size={22} />
      </button>

      {mounted && createPortal(drawer, document.body)}
    </>
  );
}
