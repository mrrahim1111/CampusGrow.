"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, User } from "lucide-react";
import { useEffect, useState } from "react";
import { ThemeToggle } from "./theme-toggle";

const SHARED_HEADER_ROUTES = new Set([
  "/dashboard",
  "/mentor",
  "/studio",
  "/profile",
  "/onboarding",
]);

/**
 * Pure Stitch Mobile App-Shell Header.
 * Renders on the 4 main tab destinations and onboarding; contextual sub-pages
 * (/careers, /curriculum, /progress, /lessons/*, /projects/*) render their own back header.
 */
export function FloatingNav({ authenticated = false }: { authenticated?: boolean }) {
  const pathname = usePathname();
  const [notifOpen, setNotifOpen] = useState(false);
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

  const showSharedHeader = SHARED_HEADER_ROUTES.has(pathname);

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

  if (!showSharedHeader) {
    return null;
  }

  return (
    <header className="relative z-40 mx-auto flex w-full max-w-md items-center justify-between gap-3 px-4 pb-2 pt-5">
      {/* Left: CampusGrow App Logo + Name + Official Tagline */}
      <Link
        href={authenticated ? "/dashboard" : "/"}
        className="flex min-w-0 items-center gap-2.5 text-[var(--cg-text)]"
      >
        <Image
          src="/brand/campusgrow-icon.jpg"
          alt="CampusGrow logo"
          width={44}
          height={44}
          className="h-11 w-11 shrink-0 rounded-xl object-cover shadow-sm"
          priority
        />
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="font-headline text-lg font-bold tracking-[-0.15px]">
            Campus<span className="text-[var(--cg-primary)]">Grow</span>
          </span>
          <span className="truncate font-body text-[11px] font-medium text-[var(--cg-text-muted)]">
            Grow Beyond the Classroom.
          </span>
        </div>
      </Link>

      {/* Right: Notifications, Theme Toggle & Profile Avatar */}
      <div className="relative flex shrink-0 items-center gap-2">
        {authenticated && (
          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={notifOpen}
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text)] transition-colors hover:bg-[var(--cg-surface-muted)]"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span
                aria-label={`${unreadCount} unread notifications`}
                className="absolute right-2.5 top-2 h-2 w-2 rounded-full bg-[var(--cg-danger)] ring-2 ring-[var(--cg-surface)]"
              />
            )}
          </button>
        )}

        <ThemeToggle />

        {authenticated && (
          <Link
            href="/profile"
            aria-label="Open profile"
            title="Profile & Settings"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 transition-colors ${
              pathname.startsWith("/profile")
                ? "border-[var(--cg-primary)] bg-[var(--cg-surface-muted)] text-[var(--cg-primary)]"
                : "border-[var(--cg-emerald-accent)] bg-[var(--cg-surface)] text-[var(--cg-text)] hover:bg-[var(--cg-surface-muted)]"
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
        )}

        {authenticated && notifOpen && (
          <div
            role="dialog"
            aria-label="Notifications"
            className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)]/95 p-3.5 text-xs shadow-lg backdrop-blur-xl"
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
    </header>
  );
}
