"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  ShoppingCart,
  User,
  LogOut,
  LayoutDashboard,
  Heart,
  Package,
  Minus,
  Pause,
  Play,
  Plus,
  ChevronDown,
  Bell,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { useNotifications } from "@/hooks/useNotifications";
import CartDrawer from "./CartDrawer";
import { DEFAULT_SUBCATEGORIES, TOP_LEVEL_CATEGORIES } from "@/lib/categories";

export default function Navbar() {
  const pathname = usePathname();
  const {
    user,
    cart,
    likedProductIds,
    heroPlaying,
    setHeroPlaying,
    heroIntensity,
    setHeroIntensity,
    setIsAuthOpen,
    isCartOpen,
    setIsCartOpen,
    searchTerm,
    setSearchTerm,
    setIsSearchOpen,
    logout,
  } = useStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileJewelryOpen, setMobileJewelryOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchExpanded, setSearchExpanded] = useState(false);
  const { notifications, unreadCount, markAllRead } = useNotifications();

  if (pathname === "/onboarding") {
    return null;
  }

  const totalCount = cart.reduce((acc, item) => acc + (item.quantity || 1), 0);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setIsSearchOpen(Boolean(value.trim()));
  };

  return (
    <header className="sticky top-0 z-40 h-[76px] sm:h-[90px] bg-white border-b border-neutral-100">
      <div className="h-full w-full px-3 sm:px-4 lg:px-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 relative">
        <div className="flex items-center gap-4 sm:gap-6 justify-self-start">
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="xl:hidden relative z-[1300] flex flex-col justify-center gap-1.5 sm:gap-2 w-7 sm:w-8 h-7 sm:h-8 cursor-pointer"
          >
            <span
              className={`block w-full h-[3px] transition-all duration-300 ${
                menuOpen
                  ? "bg-white rotate-45 translate-y-[5.5px]"
                  : "bg-neutral-500"
              }`}
            />
            <span
              className={`block w-full h-[3px] transition-all duration-300 ${
                menuOpen
                  ? "bg-white -rotate-45 -translate-y-[5.5px]"
                  : "bg-neutral-500"
              }`}
            />
          </button>

          <Link
            href="/"
            className="hidden xl:block font-retro text-[28px] tracking-[2px] text-black hover:text-[#0066FF] transition-colors"
          >
            PR3SSCTRL
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3 ml-1">
            {searchExpanded ? (
              <div className="hidden md:flex items-center border border-neutral-400 px-2.5 py-1 bg-white">
                <Search className="w-4 h-4 text-neutral-500 mr-2 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search products..."
                  className="w-40 lg:w-52 text-sm outline-none bg-transparent placeholder:text-neutral-400"
                />
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => setSearchExpanded(false)}
                  className="text-neutral-400 hover:text-black ml-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                aria-label="Search"
                onClick={() => setSearchExpanded(true)}
                className="hidden md:flex items-center justify-center text-neutral-700 hover:text-[#0066FF] transition-colors cursor-pointer"
              >
                <Search className="w-5 h-5" />
              </button>
            )}

            <button
              type="button"
              aria-label="Search"
              onClick={() => setIsSearchOpen(true)}
              className="md:hidden text-neutral-700 hover:text-[#0066FF] transition-colors cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              href="/wishlist"
              aria-label="Liked items"
              title="Liked items"
              className="relative text-neutral-700 hover:text-[#0066FF] transition-colors"
            >
              <Heart className="w-5 h-5" />
              {likedProductIds.length > 0 && (
                <span className="absolute -right-2 -top-2 w-4 h-4 rounded-full bg-[#0066FF] text-white text-[10px] font-bold flex items-center justify-center">
                  {likedProductIds.length}
                </span>
              )}
            </Link>
          </div>
        </div>

        <Link
          href="/"
          className="justify-self-center flex items-center justify-center shrink-0"
          aria-label="PR3SSCTRL Home"
        >
          <img src="/img/pc2.png" alt="PR3SSCTRL Logo" className="w-7 sm:w-9 md:w-10 h-auto object-contain" />
        </Link>

        <div className="flex items-center justify-end justify-self-end gap-2.5 sm:gap-3 lg:gap-4">
          {pathname === "/" && (
            <div className="hidden 2xl:flex items-center gap-0.5 border border-neutral-300 p-0.5 bg-neutral-50">
              <button
                type="button"
                aria-label="Calm the background"
                disabled={heroIntensity === 0}
                onClick={() => setHeroIntensity((s) => Math.max(0, s - 1))}
                className="w-7 h-7 bg-neutral-900 text-white hover:bg-[#0066FF] disabled:opacity-30 flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                aria-label={heroPlaying ? "Pause animation" : "Play animation"}
                onClick={() => setHeroPlaying(!heroPlaying)}
                className="w-7 h-7 bg-neutral-900 text-white hover:bg-[#0066FF] flex items-center justify-center cursor-pointer"
              >
                {heroPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>
              <button
                type="button"
                aria-label="Intensify the background"
                disabled={heroIntensity === 2}
                onClick={() => setHeroIntensity((s) => Math.min(2, s + 1))}
                className="w-7 h-7 bg-neutral-900 text-white hover:bg-[#0066FF] disabled:opacity-30 flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2 sm:gap-3 text-neutral-600">
            {!user ? (
              <button
                type="button"
                onClick={() => setIsAuthOpen(true)}
                className="px-2 py-1 sm:px-3 sm:py-1.5 border border-neutral-400 text-black text-xs sm:text-sm hover:bg-[#0066FF] hover:border-[#0066FF] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="sm:hidden">Login</span>
                <span className="hidden sm:inline">Signup / Login</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Notifications"
                    onClick={() => {
                      setNotifOpen((prev) => !prev);
                      void markAllRead();
                    }}
                    className="relative flex items-center justify-center hover:text-[#0066FF] transition-colors cursor-pointer"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-1.5 -top-1.5 w-4 h-4 rounded-full bg-[#0066FF] text-white text-[10px] font-bold flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 top-9 z-50 w-72 bg-white border border-neutral-200 shadow-xl p-3 space-y-2 text-xs">
                      <div className="font-retro uppercase text-neutral-800 border-b border-neutral-100 pb-1.5">
                        Notifications
                      </div>
                      {notifications.length === 0 ? (
                        <p className="text-neutral-500 py-2">No notifications yet.</p>
                      ) : (
                        <div className="max-h-60 overflow-y-auto space-y-2">
                          {notifications.map((n) => (
                            <Link
                              key={n.id}
                              href={n.link || "/orders"}
                              onClick={() => setNotifOpen(false)}
                              className="block p-2 bg-neutral-50 hover:bg-neutral-100 border border-neutral-100"
                            >
                              <div className="font-semibold text-neutral-900">{n.title}</div>
                              <div className="text-neutral-600 mt-0.5">{n.message}</div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <Link
                  href="/orders"
                  title="My Orders"
                  className="hover:text-[#0066FF] transition-colors"
                >
                  <Package className="w-5 h-5" />
                </Link>
                {user.isAdmin && (
                  <Link
                    href="/dashboard"
                    title="Admin Dashboard"
                    className="hover:text-[#0066FF] transition-colors"
                  >
                    <LayoutDashboard className="w-5 h-5" />
                  </Link>
                )}
                <Link
                  href="/profile"
                  title={`Profile Settings (${user.username})`}
                  className="flex items-center gap-1.5 text-sm text-neutral-800 hover:text-[#0066FF] transition-colors"
                >
                  <User className="w-5 h-5" />
                  <span className="hidden sm:inline max-w-[90px] truncate">{user.username}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Logout"
                  className="text-neutral-500 hover:text-red-600 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              aria-label="Shopping cart"
              onClick={() => setIsCartOpen(!isCartOpen)}
              className="relative text-neutral-700 hover:text-black cursor-pointer"
            >
              <ShoppingCart className="w-5 h-5" />
              {totalCount > 0 && (
                <span className="absolute -right-2.5 -top-2.5 w-5 h-5 rounded-full bg-[#0066FF] text-white text-[11px] font-bold flex items-center justify-center">
                  {totalCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      <div
        className={`fixed inset-0 z-[1000] bg-[#0066FF] flex flex-col items-center justify-center gap-4 font-retro transition-transform duration-300 xl:hidden overflow-y-auto py-16 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="text-white text-2xl sm:text-3xl hover:text-neutral-200 transition-colors"
        >
          HOME
        </Link>

        {TOP_LEVEL_CATEGORIES.map((cat) => {
          if (cat.slug === "jewelry") {
            const subs = DEFAULT_SUBCATEGORIES.jewelry ?? [];
            return (
              <div key={cat.slug} className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => setMobileJewelryOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-white text-2xl sm:text-3xl hover:text-neutral-200 transition-colors cursor-pointer uppercase"
                >
                  {cat.label}
                  <ChevronDown
                    className={`w-5 h-5 transition-transform ${
                      mobileJewelryOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {mobileJewelryOpen && (
                  <div className="flex flex-col items-center gap-2 mt-2 mb-1">
                    <Link
                      href="/jewelry"
                      onClick={() => setMenuOpen(false)}
                      className="text-white/90 text-base uppercase hover:text-white"
                    >
                      All Jewelry
                    </Link>
                    {subs.map((sub) => (
                      <Link
                        key={sub.slug}
                        href={`/jewelry/${sub.slug}`}
                        onClick={() => setMenuOpen(false)}
                        className="text-white/90 text-base uppercase hover:text-white"
                      >
                        {sub.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link
              key={cat.slug}
              href={`/${cat.slug}`}
              onClick={() => setMenuOpen(false)}
              className="text-white text-2xl sm:text-3xl hover:text-neutral-200 transition-colors uppercase"
            >
              {cat.label}
            </Link>
          );
        })}

        <div className="w-12 h-px bg-white/30 my-1" />

        <Link
          href="/wishlist"
          onClick={() => setMenuOpen(false)}
          className="text-white text-xl sm:text-2xl hover:text-neutral-200 transition-colors"
        >
          LIKES
        </Link>
        <Link
          href="/orders"
          onClick={() => setMenuOpen(false)}
          className="text-white text-xl sm:text-2xl hover:text-neutral-200 transition-colors"
        >
          MY ORDERS
        </Link>
        <Link
          href="/faq"
          onClick={() => setMenuOpen(false)}
          className="text-white text-xl sm:text-2xl hover:text-neutral-200 transition-colors"
        >
          FAQ
        </Link>
        {user?.isAdmin && (
          <Link
            href="/dashboard"
            onClick={() => setMenuOpen(false)}
            className="text-white text-xl sm:text-2xl hover:text-neutral-200 transition-colors"
          >
            DASHBOARD
          </Link>
        )}
      </div>

      {isCartOpen && <CartDrawer />}
    </header>
  );
}
