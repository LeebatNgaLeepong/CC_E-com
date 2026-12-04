"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BarChart3, CircleHelp, Menu, Package, Search, Settings, Store, X } from "lucide-react";
import { ThemeRow } from "@/components/ThemeToggle";
import { signOutAction } from "@/app/(auth)/actions";

const navIcons = {
  Overview: Store,
  Products: Package,
  Inventory: BarChart3,
  "Store settings": Settings,
};

export default function SellerPortalShell({
  shopName,
  email,
  nav,
  signOutTo,
  children,
}: {
  shopName: string;
  email: string;
  nav: { href: string; label: string }[];
  signOutTo: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      menuButton.current?.focus();
    };
  }, [drawerOpen]);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  const drawer = (
    <div className={`fixed inset-0 z-[70] ${drawerOpen ? "" : "pointer-events-none"}`} inert={!drawerOpen}>
      <button aria-label="Close navigation" className={`absolute inset-0 h-full w-full bg-black/30 transition-opacity ${drawerOpen ? "opacity-100" : "opacity-0"}`} onClick={() => setDrawerOpen(false)} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Seller navigation"
        className={`glass glass-drawer absolute left-0 top-0 flex h-full w-[min(88vw,380px)] flex-col p-6 transition-transform duration-300 motion-reduce:transition-none ${drawerOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between">
          <Link href="/seller" className="font-serif text-xl" onClick={() => setDrawerOpen(false)}>Conscious Clothing</Link>
          <button ref={closeButton} type="button" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full bg-ink/5"><X size={20} /></button>
        </div>
        <nav aria-label="Seller" className="mt-8">
          <ul className="grid gap-2">
            {nav.map((item) => {
              const Icon = navIcons[item.label as keyof typeof navIcons] ?? Store;
              const active = pathname === item.href || (item.href !== "/seller" && pathname.startsWith(item.href));
              return (
                <li key={item.href}>
                  <Link href={item.href} onClick={() => setDrawerOpen(false)} aria-current={active ? "page" : undefined} className={`flex min-h-12 items-center gap-3 rounded-full px-4 font-medium ${active ? "bg-sage/20 text-ink" : "hover:bg-ink/5"}`}>
                    <Icon size={20} aria-hidden /><span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="mt-auto border-t border-line pt-4">
          <ThemeRow />
          <form action={signOutAction}><button type="submit" className="min-h-11 w-full rounded-full text-sm font-semibold underline underline-offset-4">Sign out</button></form>
        </div>
      </aside>
    </div>
  );

  return (
    <div className="min-h-[100svh] portal-bg">
      <a href="#seller-main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-control focus:bg-card focus:px-4 focus:py-3">Skip to content</a>
      <header className="glass glass-strong fixed left-1/2 top-4 z-50 flex h-16 w-[min(1180px,calc(100%-2rem))] -translate-x-1/2 items-center justify-between px-3 sm:px-5">
        <div className="flex items-center gap-3">
          <button ref={menuButton} type="button" aria-label="Open navigation" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-ink/5 lg:hidden"><Menu size={21} /></button>
          <Link href="/seller" className="font-serif text-lg sm:text-xl">Conscious Clothing</Link>
        </div>
        <form action="/seller/products" className="mx-4 hidden max-w-[420px] flex-1 md:block">
          <label className="sr-only" htmlFor="seller-search">Search your products</label>
          <div className="relative">
            <Search aria-hidden className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft" size={18} />
            <input id="seller-search" name="q" placeholder="Search products" className="min-h-11 w-full rounded-full border border-line bg-card/80 pl-11 pr-4 text-sm" />
          </div>
        </form>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Search products" onClick={() => setSearchOpen(true)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-ink/5 md:hidden"><Search size={20} /></button>
          <details className="relative">
            <summary aria-label={`${shopName} profile menu`} className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full px-2 text-sm font-semibold hover:bg-ink/5 sm:px-3">
              <span className="hidden max-w-32 truncate sm:inline">{shopName}</span><span className="flex h-8 w-8 items-center justify-center rounded-full bg-sage/30" aria-hidden>{shopName.slice(0, 1).toUpperCase()}</span>
            </summary>
            <div className="absolute right-0 mt-2 w-64 rounded-card border border-line bg-card p-2 shadow-lg">
              <p className="truncate px-3 py-2 text-xs text-ink-soft">{email}</p>
              <Link className="flex min-h-11 items-center rounded-control px-3 hover:bg-surface" href="/shop">View my store</Link>
              <Link className="flex min-h-11 items-center rounded-control px-3 hover:bg-surface" href="/seller/settings">Store settings</Link>
              <Link className="flex min-h-11 items-center rounded-control px-3 hover:bg-surface" href="/support"><CircleHelp className="mr-2" size={18} />Support</Link>
              <ThemeRow />
              <form action={signOutAction}><button type="submit" className="min-h-11 w-full rounded-control px-3 text-left hover:bg-surface">Sign out</button></form>
            </div>
          </details>
        </div>
      </header>

      <aside className="fixed bottom-6 left-6 top-24 z-40 hidden w-[220px] rounded-card border border-line bg-card p-3 lg:block">
        <nav aria-label="Seller">
          <ul className="grid gap-1">
            {nav.map((item) => {
              const Icon = navIcons[item.label as keyof typeof navIcons] ?? Store;
              const active = pathname === item.href || (item.href !== "/seller" && pathname.startsWith(item.href));
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined} className={`flex min-h-12 items-center gap-3 rounded-full px-4 text-sm font-medium ${active ? "bg-sage/20 text-ink" : "text-ink-soft hover:bg-surface"}`}><Icon size={19} aria-hidden /><span>{item.label}</span></Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <main className="mx-auto max-w-[1180px] px-4 pb-20 pt-24 lg:pl-[260px]">{children}</main>
      {mounted && drawerOpen ? createPortal(drawer, document.body) : null}
      {mounted && searchOpen ? createPortal(
        <div role="dialog" aria-modal="true" aria-label="Search seller products" className="fixed inset-0 z-[80] bg-canvas p-4">
          <div className="flex items-center justify-between"><p className="font-serif text-2xl">Search</p><button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full bg-surface"><X size={20} /></button></div>
          <form action="/seller/products" className="mt-6">
            <label className="sr-only" htmlFor="seller-mobile-search">Search your products</label>
            <input ref={searchInput} id="seller-mobile-search" name="q" placeholder="Product name or SKU" className="min-h-14 w-full rounded-control border border-line bg-card px-4" />
            <button type="submit" className="btn-primary mt-4 min-h-12 w-full rounded-control">Search products</button>
          </form>
        </div>,
        document.body,
      ) : null}
    </div>
  );
}
