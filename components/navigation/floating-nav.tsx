"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, User, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "./theme-toggle";

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/curriculum", label: "Learning Hub" },
  { href: "/studio", label: "Studio" },
  { href: "/mentor", label: "AI Mentor" },
];

export function FloatingNav({ authenticated = false }: { authenticated?: boolean }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [islandVisible, setIslandVisible] = useState(true);
  const lastScrollY = useRef(0);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [notifItems, setNotifItems] = useState<
    Array<{
      id: string;
      title: string;
      body: string;
      href: string | null;
      isRead: boolean;
    }>
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;

    fetch("/api/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { account?: { image?: string | null } } | null) => {
        if (active && data?.account?.image) {
          setAvatarUrl(data.account.image);
        }
      })
      .catch(() => {});

    fetch("/api/notifications")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            notifications?: Array<{
              id: string;
              title: string;
              body: string;
              href: string | null;
              isRead: boolean;
            }>;
            unreadCount?: number;
          } | null,
        ) => {
          if (active && data?.notifications) {
            setNotifItems(data.notifications.slice(0, 6));
            setUnreadCount(data.unreadCount ?? 0);
          }
        },
      )
      .catch(() => {});

    function onAvatarChange(event: Event) {
      const custom = event as CustomEvent<string | null>;
      setAvatarUrl(custom.detail ?? null);
    }

    window.addEventListener("cg-avatar-change", onAvatarChange);
    return () => {
      active = false;
      window.removeEventListener("cg-avatar-change", onAvatarChange);
    };
  }, [authenticated]);

  useEffect(() => {
    function scheduleAutoHide() {
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (window.scrollY > 40) {
        idleTimer.current = setTimeout(() => {
          setIslandVisible(false);
        }, 2200);
      }
    }

    function onScroll() {
      const currentY = window.scrollY;
      if (currentY <= 40) {
        setIslandVisible(true);
        if (idleTimer.current) clearTimeout(idleTimer.current);
      } else if (currentY < lastScrollY.current) {
        setIslandVisible(true);
        scheduleAutoHide();
      } else if (currentY > lastScrollY.current + 6) {
        setIslandVisible(false);
      }
      lastScrollY.current = currentY;
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, []);

  return (
    <header
      onMouseEnter={() => setIslandVisible(true)}
      onFocus={() => setIslandVisible(true)}
      className="sticky top-0 z-40 mx-auto w-full max-w-6xl px-4 pt-4"
    >
      <div className="relative flex items-center justify-between gap-3">
        {/* Left: Brand Identity (auto-hides with scroll) */}
        <Link
          href={authenticated ? "/dashboard" : "/"}
          className={`flex items-center gap-2.5 rounded-2xl border border-[var(--cg-border)]/70 bg-[var(--cg-surface)]/85 py-1.5 pl-2 pr-3.5 text-[var(--cg-text)] shadow-sm backdrop-blur-md transition-all duration-300 ease-out hover:bg-[var(--cg-surface)] ${
            islandVisible
              ? "translate-y-0 opacity-100"
              : "pointer-events-none -translate-y-3 opacity-0"
          }`}
        >
          <Image
            src="/brand/campusgrow-icon.jpg"
            alt="CampusGrow logo"
            width={32}
            height={32}
            className="h-8 w-8 rounded-xl object-cover shadow-xs"
            priority
          />
          <div className="flex flex-col leading-tight">
            <span className="font-headline text-sm font-bold tracking-tight sm:text-base">
              Campus<span className="text-[var(--cg-primary)]">Grow</span>
            </span>
            <span className="text-[10px] font-medium text-[var(--cg-text-muted)]">
              Grow Beyond the Classroom.
            </span>
          </div>
        </Link>

        {/* Center: Cinematic Dynamic Island (navigation links only) */}
        <nav
          aria-label="Primary navigation"
          className={`hidden items-center gap-1 rounded-full border border-[var(--cg-border)]/80 bg-[var(--cg-surface)]/90 px-2 py-1.5 shadow-[0_12px_32px_-10px_rgba(16,43,36,0.24)] backdrop-blur-xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex ${
            islandVisible
              ? "translate-y-0 scale-100 opacity-100 blur-none"
              : "pointer-events-none -translate-y-5 scale-90 opacity-0 blur-[2px]"
          }`}
        >
          {authenticated ? (
            navItems.map((item) => {
              const active =
                pathname === item.href ||
                pathname.startsWith(`${item.href}/`) ||
                (item.href === "/studio" &&
                  (pathname.startsWith("/projects") ||
                    pathname.startsWith("/assessments")));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-150 ${
                    active
                      ? "bg-[var(--cg-surface-muted)] text-[var(--cg-primary)] shadow-xs"
                      : "text-[var(--cg-text-muted)] hover:bg-[var(--cg-surface-muted)]/60 hover:text-[var(--cg-text)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })
          ) : (
            <>
              <Link
                href="/#curriculum"
                className="rounded-full px-4 py-1.5 text-sm font-medium text-[var(--cg-text-muted)] transition-colors hover:bg-[var(--cg-surface-muted)]/60 hover:text-[var(--cg-text)]"
              >
                Curriculum
              </Link>
              <Link
                href="/#mentor"
                className="rounded-full px-4 py-1.5 text-sm font-medium text-[var(--cg-text-muted)] transition-colors hover:bg-[var(--cg-surface-muted)]/60 hover:text-[var(--cg-text)]"
              >
                AI Mentor
              </Link>
              <Link
                href="/#projects"
                className="rounded-full px-4 py-1.5 text-sm font-medium text-[var(--cg-text-muted)] transition-colors hover:bg-[var(--cg-surface-muted)]/60 hover:text-[var(--cg-text)]"
              >
                Studio
              </Link>
            </>
          )}
        </nav>

        {/* Right: Notifications, Mode Toggle & Profile / Auth */}
        <div
          className={`relative flex items-center gap-2 transition-all duration-300 ease-out ${
            islandVisible
              ? "translate-y-0 opacity-100"
              : "pointer-events-none -translate-y-3 opacity-0"
          }`}
        >
          {authenticated && (
            <button
              type="button"
              aria-label="Notifications"
              aria-expanded={notifOpen}
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text)] transition-colors hover:bg-[var(--cg-surface-muted)]"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  aria-label={`${unreadCount} unread notifications`}
                  className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--cg-danger)] ring-2 ring-[var(--cg-surface)]"
                />
              )}
            </button>
          )}
          <ThemeToggle />
          {authenticated ? (
            <Link
              href="/profile"
              aria-label="Open profile, preferences, and role explorer"
              title="Profile, Preferences & Role Explorer"
              className={`inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 backdrop-blur-md transition-colors ${
                pathname.startsWith("/profile")
                  ? "border-[var(--cg-primary)] bg-[var(--cg-surface-muted)] text-[var(--cg-primary)]"
                  : "border-[var(--cg-emerald-accent)] bg-[var(--cg-surface)]/85 text-[var(--cg-text)] hover:bg-[var(--cg-surface-muted)]"
              }`}
            >
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-4 w-4" aria-hidden="true" />
              )}
            </Link>
          ) : (
            <>
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/sign-in"
                  className="rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)]/85 px-3.5 py-1.5 text-sm font-medium text-[var(--cg-text)] backdrop-blur-md transition-colors hover:bg-[var(--cg-surface-muted)]"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-up"
                  className="rounded-full bg-[var(--cg-primary)] px-3.5 py-1.5 text-sm font-medium text-[var(--cg-on-primary)] transition-colors hover:bg-[var(--cg-primary-hover)]"
                >
                  Get started
                </Link>
              </div>
              <button
                type="button"
                aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((prev) => !prev)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)]/85 text-[var(--cg-text)] backdrop-blur-md transition-colors hover:bg-[var(--cg-surface-muted)] lg:hidden"
              >
                {mobileOpen ? (
                  <X className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Menu className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </>
          )}

          {authenticated && notifOpen && (
            <div
              role="dialog"
              aria-label="Notifications"
              className="absolute right-0 top-11 z-50 w-72 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)]/95 p-3.5 text-xs shadow-lg backdrop-blur-xl"
            >
              <div className="flex items-center justify-between gap-2 pb-2">
                <span className="font-headline text-sm font-bold text-[var(--cg-text)]">
                  Notifications
                </span>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        fetch("/api/notifications", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ markAll: true }),
                        })
                          .then((res) => (res.ok ? res.json() : null))
                          .then((data) => {
                            if (data?.notifications) {
                              setNotifItems(data.notifications.slice(0, 6));
                              setUnreadCount(data.unreadCount ?? 0);
                            }
                          })
                          .catch(() => {});
                      }}
                      className="text-[11px] font-semibold text-[var(--cg-primary)] hover:underline"
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] font-semibold text-[var(--cg-text-muted)] hover:underline"
                  >
                    Close
                  </button>
                </div>
              </div>
              {notifItems.length === 0 ? (
                <p className="text-[var(--cg-text-muted)]">
                  You are all caught up. Complete lessons and Studio milestones to track updates here.
                </p>
              ) : (
                <ul className="max-h-60 space-y-2 overflow-y-auto">
                  {notifItems.map((item) => (
                    <li
                      key={item.id}
                      className={`rounded-xl border p-2.5 ${
                        item.isRead
                          ? "border-[var(--cg-border)] bg-[var(--cg-background)]"
                          : "border-[var(--cg-emerald-accent)]/40 bg-[var(--cg-surface-muted)]/60"
                      }`}
                    >
                      <p className="font-semibold text-[var(--cg-text)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--cg-text-muted)]">
                        {item.body}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {mobileOpen && (
        <div className="mx-auto mt-2 w-64 rounded-3xl border border-[var(--cg-border)]/80 bg-[var(--cg-surface)]/95 p-2.5 shadow-[0_16px_40px_-12px_rgba(16,43,36,0.28)] backdrop-blur-xl lg:hidden">
          <div className="flex flex-col gap-1">
            {authenticated ? (
              <>
                {navItems.map((item) => {
                  const active =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                        active
                          ? "bg-[var(--cg-surface-muted)] text-[var(--cg-primary)]"
                          : "text-[var(--cg-text)] hover:bg-[var(--cg-surface-muted)]"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full px-4 py-2 text-sm font-medium text-[var(--cg-text)] hover:bg-[var(--cg-surface-muted)]"
                >
                  Profile, Settings & Roles
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full px-4 py-2 text-center text-sm font-medium text-[var(--cg-text)] hover:bg-[var(--cg-surface-muted)]"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-up"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-[var(--cg-primary)] px-4 py-2 text-center text-sm font-medium text-[var(--cg-on-primary)]"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
