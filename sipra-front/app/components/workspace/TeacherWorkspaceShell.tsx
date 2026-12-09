"use client";

import React, { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { RiMenuLine } from "@remixicon/react";
import { api } from "@/lib/api";
import { getGlobalSubdomain, setGlobalSubdomain } from "@/lib/subdomain";
import {
  TEACHER_PRIMARY_NAV,
  TEACHER_SECONDARY_NAV,
  TeacherSidebar,
} from "./TeacherSidebar";

const STORAGE_KEY = "sipra_teacher_sidebar_collapsed";
const STORAGE_EVENT = "sipra-teacher-sidebar-change";

function subscribeToSidebarStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getSidebarCollapsedSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getSidebarCollapsedServerSnapshot(): boolean {
  return false;
}

function getActivePageTitle(pathname: string): string {
  const allItems = [...TEACHER_PRIMARY_NAV, ...TEACHER_SECONDARY_NAV];
  const exact = allItems.find((item) => item.href === pathname);
  if (exact) return exact.label;

  const nested = allItems.find(
    (item) => item.href !== "/workspace/t" && pathname.startsWith(`${item.href}/`)
  );
  return nested?.label ?? "Teacher Workspace";
}

export function TeacherWorkspaceShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tenantChecked, setTenantChecked] = useState(false);
  const [tenantSubdomain, setTenantSubdomain] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function resolveTenantSubdomain() {
      try {
        const existing = getGlobalSubdomain();
        if (existing) {
          if (active) setTenantSubdomain(existing);
          return;
        }

        const { data } = await api.get<{
          data?: {
            tenants?: Array<{ subdomain?: string }>;
          };
        }>("/tenants", { params: { limit: 1 } });

        if (!active) return;

        const fetchedSubdomain = data?.data?.tenants?.[0]?.subdomain;
        if (fetchedSubdomain) {
          setGlobalSubdomain(fetchedSubdomain);
          setTenantSubdomain(fetchedSubdomain);
        }
      } catch {
        // 401 is handled by api interceptor; other errors let workspace views render
      } finally {
        if (active) setTenantChecked(true);
      }
    }

    resolveTenantSubdomain();
    return () => {
      active = false;
    };
  }, []);

  const collapsed = useSyncExternalStore(
    subscribeToSidebarStorage,
    getSidebarCollapsedSnapshot,
    getSidebarCollapsedServerSnapshot
  );

  const toggleCollapse = useCallback(() => {
    const next = !getSidebarCollapsedSnapshot();
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }, []);

  // Keyboard shortcut: Ctrl+B / Cmd+B toggles desktop sidebar
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "b"
      ) {
        event.preventDefault();
        toggleCollapse();
      } else if (event.key === "Escape" && mobileOpen) {
        setMobileOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, toggleCollapse]);

  const pageTitle = getActivePageTitle(pathname);

  return (
    <div className="flex min-h-screen w-full bg-[var(--background)] text-[var(--foreground)]">
      {/* Desktop expandable/collapsible sidebar */}
      <div className="hidden lg:block sticky top-0 h-screen shrink-0">
        <TeacherSidebar
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
        />
      </div>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
          />
          <div className="relative z-10 h-full">
            <TeacherSidebar
              collapsed={false}
              onToggleCollapse={toggleCollapse}
              mobile
              onCloseMobile={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main content column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors lg:hidden cursor-pointer"
            >
              <RiMenuLine className="size-5" aria-hidden />
            </button>
            <h1 className="truncate text-[16px] font-semibold text-[var(--foreground)]">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {tenantSubdomain && (
              <span className="hidden sm:inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-[12px] font-medium text-[var(--muted-foreground)]">
                {tenantSubdomain}.sipra.lk
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--success-border)] bg-[var(--success-background)] px-2.5 py-1 text-[12px] font-medium text-[var(--success)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
              Teacher Portal
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {tenantChecked ? (
            children
          ) : (
            <div className="flex min-h-[240px] items-center justify-center">
              <div className="h-6 w-6 rounded-full border-2 border-[var(--border-strong)] border-t-[var(--primary)] animate-spin" />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
