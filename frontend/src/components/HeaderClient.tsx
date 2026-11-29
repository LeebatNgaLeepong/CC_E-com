"use client";

import Link from "next/link";
import { Search, ShoppingBag, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import MobileNav from "./MobileNav";
import ThemeToggle from "./ThemeToggle";
import type { HeaderAccount } from "./Header";

export default function HeaderClient({ account }: { account: HeaderAccount }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadCount = () => {
      fetch("/api/cart", { cache: "no-store" })
        .then((response) => response.json())
        .then((data: unknown) => {
          if (typeof data === "object" && data !== null && "count" in data) {
            const count = (data as { count?: unknown }).count;
            setCartCount(typeof count === "number" ? count : 0);
          }
        })
        .catch(() => setCartCount(0));
    };
    loadCount();
    window.addEventListener("focus", loadCount);
    return () => window.removeEventListener("focus", loadCount);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const searchButton = searchButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    searchInputRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = searchPanelRef.current?.querySelectorAll<HTMLElement>(
        "input:not([disabled]), button:not([disabled])",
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
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      searchButton?.focus();
    };
  }, [searchOpen]);

  const closeSearch = () => setSearchOpen(false);

  return (
    <>
      <header className="header">
        <div className="flex items-center">
          <nav className="hidden gap-8 text-base md:flex" aria-label="Primary navigation">
            <Link href="/shop">Shop</Link>
            <Link href="/collections">Collections</Link>
            <Link href="/our-story">Our story</Link>
          </nav>
          <MobileNav account={account} />
        </div>
        <Link className="wordmark" href="/" aria-label="Conscious Clothing home">
          Conscious<span>Clothing</span>
        </Link>
        <div className="header-actions">
          <ThemeToggle className="hidden md:flex" />
          <button
            ref={searchButtonRef}
            type="button"
            className="icon-button"
            aria-label="Search"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={18} aria-hidden />
            <span>Search</span>
          </button>
          <Link className="icon-button bag-button" href="/cart" aria-label={`Open bag, ${cartCount} items`}>
            <ShoppingBag size={18} />
            {cartCount > 0 && <span className="bag-count">{cartCount}</span>}
          </Link>
        </div>
      </header>
      {searchOpen && (
        <div
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Search"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeSearch();
          }}
        >
          <div ref={searchPanelRef} className="search-overlay-bar">
            <form action="/shop" className="search-overlay-form">
              <Search size={20} className="search-overlay-leading text-ink-soft" aria-hidden />
              <input
                ref={searchInputRef}
                type="search"
                enterKeyHint="search"
                name="q"
                placeholder="Search pieces"
                aria-label="Search pieces"
                className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-soft"
              />
              <button type="submit" className="search-overlay-submit" aria-label="Search">
                <Search size={18} aria-hidden />
                <span>Search</span>
              </button>
              <button
                type="button"
                onClick={closeSearch}
                className="search-overlay-close"
                aria-label="Close search"
              >
                <X size={20} aria-hidden />
                <span>Close</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
