"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, Code2, Home, User } from "lucide-react";

const bottomTabs = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/mentor", label: "AI Mentor", icon: Bot },
  { href: "/studio", label: "Studio", icon: Code2 },
  { href: "/profile", label: "Profile", icon: User },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main Student Navigation"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-[368px] rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)]/92 px-2 py-2 shadow-[0_12px_32px_-8px_rgba(16,28,53,0.18)] backdrop-blur-xl"
    >
      <ul className="grid grid-cols-4 items-center gap-1">
        {bottomTabs.map((tab) => {
          const Icon = tab.icon;
          const active =
            pathname === tab.href ||
            pathname.startsWith(`${tab.href}/`) ||
            (tab.href === "/studio" &&
              (pathname.startsWith("/projects") ||
                pathname.startsWith("/assessments")));

          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors duration-150 ${
                  active
                    ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)] shadow-xs"
                    : "text-[var(--cg-text-muted)] hover:bg-[var(--cg-surface-muted)]/60 hover:text-[var(--cg-text)]"
                }`}
              >
                <Icon
                  className={`h-[20px] w-[20px] ${active ? "stroke-[2.25]" : "stroke-[1.9]"}`}
                  aria-hidden="true"
                />
                <span className="font-label text-[11px] font-semibold leading-none tracking-[0.2px]">
                  {tab.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
