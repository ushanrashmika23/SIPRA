"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  RiBankCardLine,
  RiBookOpenLine,
  RiCalendarLine,
  RiCloseLine,
  RiGroupLine,
  RiHomeLine,
  RiLogoutBoxRLine,
  RiSearchLine,
  RiSettings4Line,
  RiSideBarFill,
  RiUser3Line,
} from "@remixicon/react";
import { api } from "@/lib/api";
import { cx } from "@/utils/cx";

export interface TeacherNavItem {
  key: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  badge?: string | number;
}

export const TEACHER_PRIMARY_NAV: TeacherNavItem[] = [
  {
    key: "overview",
    label: "Overview",
    href: "/workspace/t",
    icon: RiHomeLine,
  },
  {
    key: "classes",
    label: "Classes",
    href: "/workspace/t/classes",
    icon: RiBookOpenLine,
  },
  {
    key: "students",
    label: "Students",
    href: "/workspace/t/students",
    icon: RiGroupLine,
  },
  {
    key: "schedule",
    label: "Schedule",
    href: "/workspace/t/schedule",
    icon: RiCalendarLine,
  },
  {
    key: "payments",
    label: "Payments",
    href: "/workspace/t/payments",
    icon: RiBankCardLine,
  },
];

export const TEACHER_SECONDARY_NAV: TeacherNavItem[] = [
  {
    key: "settings",
    label: "Academy Settings",
    href: "/workspace/t/settings",
    icon: RiSettings4Line,
  },
];

interface TeacherSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobile?: boolean;
  onCloseMobile?: () => void;
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/workspace/t") {
    return pathname === "/workspace/t";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TeacherSidebar({
  collapsed,
  onToggleCollapse,
  mobile = false,
  onCloseMobile,
}: TeacherSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const isCollapsed = mobile ? false : collapsed;
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPrimary = useMemo(
    () =>
      TEACHER_PRIMARY_NAV.filter((item) =>
        item.label.toLowerCase().includes(normalizedQuery)
      ),
    [normalizedQuery]
  );

  const filteredSecondary = useMemo(
    () =>
      TEACHER_SECONDARY_NAV.filter((item) =>
        item.label.toLowerCase().includes(normalizedQuery)
      ),
    [normalizedQuery]
  );

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await api.post("/auth/logout");
    } catch {
      // Clear local session regardless of backend response
    } finally {
      setLoggingOut(false);
      onCloseMobile?.();
      router.push("/auth");
      router.refresh();
    }
  };

  return (
    <aside
      aria-label="Teacher workspace navigation"
      className={cx(
        "flex h-full shrink-0 flex-col justify-between bg-[var(--surface)] border-e border-[var(--border)]",
        "transition-[width] duration-300 ease-in-out overflow-hidden",
        isCollapsed ? "w-[72px] p-3" : "w-[256px] p-3.5"
      )}
    >
      {/* Top section: Brand + Collapse toggle + Search + Primary nav */}
      <div className="flex min-h-0 flex-col gap-4">
        {/* Brand & Collapse Header */}
        <div
          className={cx(
            "flex items-center",
            isCollapsed ? "flex-col gap-3" : "justify-between gap-2"
          )}
        >
          <Link
            href="/workspace/t"
            onClick={onCloseMobile}
            className={cx(
              "flex items-center gap-3 min-w-0 rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]",
              isCollapsed && "justify-center"
            )}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold text-[15px] shadow-xs">
              S
            </div>
            {!isCollapsed && (
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-[14px] font-semibold leading-tight text-[var(--foreground)]">
                  SIPRA
                </span>
                <span className="truncate text-[12px] leading-tight text-[var(--muted-foreground)]">
                  Teacher Portal
                </span>
              </div>
            )}
          </Link>

          {mobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            >
              <RiCloseLine className="size-5" aria-hidden />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!isCollapsed}
              title={isCollapsed ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"}
              className={cx(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
              )}
            >
              <RiSideBarFill
                className={cx(
                  "size-[18px] transition-transform duration-300 ease-in-out",
                  isCollapsed ? "rotate-180" : ""
                )}
                aria-hidden
              />
            </button>
          )}
        </div>

        {/* Quick filter / search */}
        {isCollapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar to search"
            title="Search navigation"
            className="flex h-10 w-full items-center justify-center rounded-[10px] bg-[var(--surface-muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
          >
            <RiSearchLine className="size-[18px]" aria-hidden />
          </button>
        ) : (
          <div className="relative flex items-center">
            <RiSearchLine
              className="pointer-events-none absolute start-3 size-4 text-[var(--muted-foreground)]"
              aria-hidden
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter menu..."
              aria-label="Filter teacher navigation"
              className="h-9 w-full rounded-[10px] border border-[var(--border)] bg-[var(--background)] ps-9 pe-3 text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15 transition-colors"
            />
          </div>
        )}

        {/* Primary Navigation */}
        <nav className="flex flex-col gap-1 overflow-y-auto">
          {!isCollapsed && (
            <span className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted-foreground)]">
              Workspace
            </span>
          )}

          {filteredPrimary.length === 0 && filteredSecondary.length === 0 ? (
            !isCollapsed && (
              <p className="px-3 py-2 text-[13px] text-[var(--muted-foreground)]">
                No matching sections
              </p>
            )
          ) : (
            filteredPrimary.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={onCloseMobile}
                  aria-current={active ? "page" : undefined}
                  aria-label={item.label}
                  title={isCollapsed ? item.label : undefined}
                  className={cx(
                    "flex h-10 items-center rounded-[10px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]",
                    isCollapsed ? "justify-center px-0" : "gap-3 px-3",
                    active
                      ? "bg-[var(--primary)] text-[var(--primary-foreground)] font-medium shadow-xs"
                      : "text-[var(--subtle-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                  )}
                >
                  <Icon
                    className={cx(
                      "size-[19px] shrink-0",
                      active
                        ? "text-[var(--primary-foreground)]"
                        : "text-[var(--muted-foreground)]"
                    )}
                    aria-hidden
                  />
                  {!isCollapsed && (
                    <span className="truncate text-[14px] leading-none">
                      {item.label}
                    </span>
                  )}
                  {!isCollapsed && item.badge !== undefined && (
                    <span
                      className={cx(
                        "ms-auto rounded-full px-2 py-0.5 text-[11px] font-medium",
                        active
                          ? "bg-white/20 text-[var(--primary-foreground)]"
                          : "bg-[var(--surface-muted)] text-[var(--muted-foreground)]"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })
          )}
        </nav>
      </div>

      {/* Bottom section: Secondary nav + Teacher profile + Logout */}
      <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-3">
        <nav className="flex flex-col gap-1">
          {filteredSecondary.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(pathname, item.href);
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={onCloseMobile}
                aria-current={active ? "page" : undefined}
                aria-label={item.label}
                title={isCollapsed ? item.label : undefined}
                className={cx(
                  "flex h-10 items-center rounded-[10px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]",
                  isCollapsed ? "justify-center px-0" : "gap-3 px-3",
                  active
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)] font-medium shadow-xs"
                    : "text-[var(--subtle-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                )}
              >
                <Icon
                  className={cx(
                    "size-[19px] shrink-0",
                    active
                      ? "text-[var(--primary-foreground)]"
                      : "text-[var(--muted-foreground)]"
                  )}
                  aria-hidden
                />
                {!isCollapsed && (
                  <span className="truncate text-[14px] leading-none">
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label="Sign out"
            title={isCollapsed ? "Sign out" : undefined}
            className={cx(
              "flex h-10 w-full items-center rounded-[10px] text-[var(--subtle-foreground)] hover:bg-[var(--destructive-background)] hover:text-[var(--destructive)] transition-colors cursor-pointer disabled:opacity-60 outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]",
              isCollapsed ? "justify-center px-0" : "gap-3 px-3"
            )}
          >
            <RiLogoutBoxRLine className="size-[19px] shrink-0" aria-hidden />
            {!isCollapsed && (
              <span className="truncate text-[14px] leading-none">
                {loggingOut ? "Signing out..." : "Sign out"}
              </span>
            )}
          </button>
        </nav>

        {/* Teacher Account Summary */}
        <div
          className={cx(
            "mt-1 flex items-center rounded-[12px] border border-[var(--border)] bg-[var(--background)] p-2",
            isCollapsed ? "justify-center" : "gap-2.5"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFEDD5] text-[#C2410C]">
            <RiUser3Line className="size-4" aria-hidden />
          </div>
          {!isCollapsed && (
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-[13px] font-medium text-[var(--foreground)]">
                Teacher Account
              </span>
              <span className="truncate text-[11px] text-[var(--muted-foreground)]">
                Active workspace
              </span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
