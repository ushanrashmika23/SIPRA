"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  RiAddLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiBookOpenLine,
  RiCheckLine,
  RiEditLine,
  RiGroupLine,
  RiLayoutGridLine,
  RiListUnordered,
  RiPauseCircleLine,
  RiPlayCircleLine,
  RiSearchLine,
} from "@remixicon/react";
import { api, getApiErrorMessage } from "@/lib/api";
import { AlertBanner } from "@/app/components/auth/AuthShell";
import { cx } from "@/utils/cx";
import { ClassFormModal } from "./ClassFormModal";
import type { ClassItem, ClassPagination } from "./types";

type ViewMode = "grid" | "list";
type StatusFilter = "all" | "active" | "inactive";

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function formatClassFee(fee: string | number | undefined): string {
  const amount = Number(fee ?? 0);
  if (!Number.isFinite(amount) || amount <= 0) {
    return "Free";
  }
  return `LKR ${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium",
        isActive
          ? "border-[var(--success-border)] bg-[var(--success-background)] text-[var(--success)]"
          : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--muted-foreground)]"
      )}
    >
      {isActive ? (
        <RiCheckLine className="size-3.5" aria-hidden />
      ) : (
        <RiPauseCircleLine className="size-3.5" aria-hidden />
      )}
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

export function ClassesManager() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [pagination, setPagination] = useState<ClassPagination>({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 0,
  });

  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(9);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassItem | null>(null);

  const [reloadTick, setReloadTick] = useState(0);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;

    async function loadClasses() {
      try {
        const params: Record<string, string | number> = {
          page,
          limit,
        };
        if (debouncedSearch) {
          params.search = debouncedSearch;
        }
        if (statusFilter === "active") {
          params.is_active = "true";
        } else if (statusFilter === "inactive") {
          params.is_active = "false";
        }

        const { data } = await api.get<{
          data?: {
            classes?: ClassItem[];
            pagination?: ClassPagination;
          };
        }>("/classes", { params });

        if (!active) return;

        setClasses(data?.data?.classes ?? []);
        setPagination(
          data?.data?.pagination ?? {
            page,
            limit,
            total: 0,
            totalPages: 0,
          }
        );
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          getApiErrorMessage(
            err,
            "Unable to load classes.",
            "Network error while loading classes."
          )
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadClasses();
    return () => {
      active = false;
    };
  }, [page, limit, debouncedSearch, statusFilter, reloadTick]);

  const refreshClasses = useCallback(() => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const handleOpenCreate = () => {
    setEditingClass(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (cls: ClassItem) => {
    setEditingClass(cls);
    setModalOpen(true);
  };

  const handleSaved = (saved: ClassItem, mode: "create" | "edit") => {
    if (mode === "edit") {
      setClasses((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      );
    } else {
      setPage(1);
      refreshClasses();
    }
  };

  const handleToggleActive = async (cls: ClassItem) => {
    if (togglingId) return;
    setTogglingId(cls.id);
    setError(null);

    try {
      const action = cls.is_active ? "deactivate" : "activate";
      const { data } = await api.patch<{ data?: { class?: ClassItem } }>(
        `/classes/${encodeURIComponent(cls.id)}/${action}`,
        {}
      );
      const updated = data?.data?.class;
      if (updated) {
        setClasses((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      } else {
        refreshClasses();
      }
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          `Failed to ${cls.is_active ? "deactivate" : "activate"} class.`,
          "Network error while updating class status."
        )
      );
    } finally {
      setTogglingId(null);
    }
  };

  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endItem = Math.min(
    pagination.page * pagination.limit,
    pagination.total
  );

  const hasActiveFilters = Boolean(debouncedSearch) || statusFilter !== "all";

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[var(--foreground)]">
            Classes
          </h2>
          <p className="mt-1 text-[14px] text-[var(--muted-foreground)]">
            Create, organize, and manage classes in your academy.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-[var(--primary)] px-4 text-[14px] font-medium text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] transition-colors cursor-pointer shadow-xs"
        >
          <RiAddLine className="size-[18px]" aria-hidden />
          Add New Class
        </button>
      </div>

      {/* Toolbar: Search, Status Filter, View Switcher */}
      <div className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <RiSearchLine
              className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 size-4 text-[var(--muted-foreground)]"
              aria-hidden
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search classes by name..."
              aria-label="Search classes"
              className="h-9 w-full rounded-[8px] border border-[var(--border)] bg-[var(--background)] ps-9 pe-3 text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15 transition-colors"
            />
          </div>

          {/* Status Filter */}
          <div
            role="group"
            aria-label="Filter by class status"
            className="inline-flex h-9 items-center rounded-[8px] border border-[var(--border)] bg-[var(--background)] p-0.5"
          >
            {(
              [
                { key: "all", label: "All" },
                { key: "active", label: "Active" },
                { key: "inactive", label: "Inactive" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setStatusFilter(opt.key);
                  setPage(1);
                }}
                className={cx(
                  "h-full rounded-[6px] px-3 text-[12px] font-medium transition-colors cursor-pointer",
                  statusFilter === opt.key
                    ? "bg-[var(--surface)] text-[var(--foreground)] shadow-2xs"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* View Mode Switcher */}
        <div
          role="group"
          aria-label="Switch layout view"
          className="inline-flex h-9 self-start items-center rounded-[8px] border border-[var(--border)] bg-[var(--background)] p-0.5 sm:self-auto"
        >
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
            className={cx(
              "inline-flex h-full items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-medium transition-colors cursor-pointer",
              viewMode === "grid"
                ? "bg-[var(--surface)] text-[var(--foreground)] shadow-2xs"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            )}
          >
            <RiLayoutGridLine className="size-4" aria-hidden />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-label="List view"
            aria-pressed={viewMode === "list"}
            className={cx(
              "inline-flex h-full items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-medium transition-colors cursor-pointer",
              viewMode === "list"
                ? "bg-[var(--surface)] text-[var(--foreground)] shadow-2xs"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            )}
          >
            <RiListUnordered className="size-4" aria-hidden />
            List
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex flex-col gap-2">
          <AlertBanner variant="error" message={error} />
          <div>
            <button
              type="button"
              onClick={refreshClasses}
              className="text-[13px] font-medium text-[var(--primary)] hover:text-[var(--primary-hover)] cursor-pointer"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        viewMode === "grid" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-44 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 animate-pulse"
              >
                <div className="h-5 w-2/3 rounded bg-[var(--surface-muted)]" />
                <div className="mt-3 h-4 w-full rounded bg-[var(--surface-muted)]" />
                <div className="mt-2 h-4 w-4/5 rounded bg-[var(--surface-muted)]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 animate-pulse">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="my-3 h-10 w-full rounded bg-[var(--surface-muted)]"
              />
            ))}
          </div>
        )
      ) : classes.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF7ED] text-[var(--primary)]">
            <RiBookOpenLine className="size-6" aria-hidden />
          </div>
          <h3 className="mt-4 text-[16px] font-semibold text-[var(--foreground)]">
            {hasActiveFilters ? "No classes match your filters" : "No classes yet"}
          </h3>
          <p className="mt-1 max-w-sm text-[13px] text-[var(--muted-foreground)]">
            {hasActiveFilters
              ? "Try adjusting your search query or status filter."
              : "Create your first class to start organizing lessons and enrolling students."}
          </p>
          <div className="mt-5">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setDebouncedSearch("");
                  setStatusFilter("all");
                  setPage(1);
                }}
                className="h-9 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-4 text-[13px] font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
              >
                Clear filters
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[var(--primary)] px-4 text-[13px] font-medium text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] transition-colors cursor-pointer"
              >
                <RiAddLine className="size-4" aria-hidden />
                Add New Class
              </button>
            )}
          </div>
        </div>
      ) : viewMode === "grid" ? (
        /* Grid View */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => {
            const studentCount = cls._count?.classStudents ?? 0;
            const isToggling = togglingId === cls.id;

            return (
              <article
                key={cls.id}
                className="flex flex-col justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[16px] font-semibold leading-snug text-[var(--foreground)] line-clamp-1">
                      {cls.name}
                    </h3>
                    <StatusBadge isActive={cls.is_active} />
                  </div>

                  <p className="text-[13px] leading-[1.5] text-[var(--muted-foreground)] line-clamp-2 min-h-[39px]">
                    {cls.description || "No description provided."}
                  </p>
                </div>

                <div className="mt-4 flex flex-col gap-3 border-t border-[var(--border)] pt-3.5">
                  <div className="flex items-center justify-between text-[12px] text-[var(--muted-foreground)]">
                    <span className="inline-flex items-center gap-1.5">
                      <RiGroupLine className="size-4" aria-hidden />
                      {studentCount} {studentCount === 1 ? "student" : "students"}
                    </span>
                    <span className="font-semibold text-[var(--foreground)] tabular-nums">
                      {formatClassFee(cls.class_fee)}
                    </span>
                  </div>

                  <div className="text-[11px] text-[var(--muted-foreground)]">
                    Created {formatDate(cls.createdAt)}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(cls)}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                    >
                      <RiEditLine className="size-3.5" aria-hidden />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(cls)}
                      disabled={isToggling}
                      className={cx(
                        "inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[8px] border px-3 text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-60",
                        cls.is_active
                          ? "border-[var(--border)] bg-[var(--background)] text-[var(--subtle-foreground)] hover:bg-[var(--surface-muted)]"
                          : "border-[var(--success-border)] bg-[var(--success-background)] text-[var(--success)] hover:opacity-90"
                      )}
                    >
                      {cls.is_active ? (
                        <>
                          <RiPauseCircleLine className="size-3.5" aria-hidden />
                          {isToggling ? "Updating..." : "Deactivate"}
                        </>
                      ) : (
                        <>
                          <RiPlayCircleLine className="size-3.5" aria-hidden />
                          {isToggling ? "Updating..." : "Activate"}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start">
              <thead>
                <tr className="h-11 border-b border-[var(--border)] bg-[var(--background)] text-[12px] font-semibold uppercase tracking-[0.03em] text-[var(--muted-foreground)]">
                  <th className="px-4 text-start">Class</th>
                  <th className="px-4 text-start">Status</th>
                  <th className="px-4 text-end">Fee</th>
                  <th className="px-4 text-end">Students</th>
                  <th className="px-4 text-start">Created</th>
                  <th className="px-4 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-[13px]">
                {classes.map((cls) => {
                  const studentCount = cls._count?.classStudents ?? 0;
                  const isToggling = togglingId === cls.id;

                  return (
                    <tr
                      key={cls.id}
                      className="h-[56px] hover:bg-[var(--surface-hover)] transition-colors"
                    >
                      <td className="px-4 py-3 max-w-[360px]">
                        <div className="font-medium text-[var(--foreground)] truncate">
                          {cls.name}
                        </div>
                        {cls.description && (
                          <div className="text-[12px] text-[var(--muted-foreground)] truncate">
                            {cls.description}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge isActive={cls.is_active} />
                      </td>
                      <td className="px-4 py-3 text-end font-medium tabular-nums text-[var(--foreground)] whitespace-nowrap">
                        {formatClassFee(cls.class_fee)}
                      </td>
                      <td className="px-4 py-3 text-end tabular-nums text-[var(--foreground)] whitespace-nowrap">
                        {studentCount}
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)] whitespace-nowrap">
                        {formatDate(cls.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-end whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(cls)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                          >
                            <RiEditLine className="size-3.5" aria-hidden />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(cls)}
                            disabled={isToggling}
                            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--background)] px-2.5 text-[12px] font-medium text-[var(--subtle-foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {cls.is_active ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Bar */}
      {!loading && pagination.total > 0 && (
        <div className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 text-[13px] text-[var(--muted-foreground)]">
            <span>
              Showing <strong className="font-medium text-[var(--foreground)]">{startItem}</strong>–
              <strong className="font-medium text-[var(--foreground)]">{endItem}</strong> of{" "}
              <strong className="font-medium text-[var(--foreground)]">{pagination.total}</strong>{" "}
              {pagination.total === 1 ? "class" : "classes"}
            </span>

            <label className="inline-flex items-center gap-1.5">
              <span className="sr-only">Items per page</span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Classes per page"
                className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--background)] px-2 text-[12px] text-[var(--foreground)] outline-none focus:border-[var(--primary)]"
              >
                <option value={9}>9 / page</option>
                <option value={12}>12 / page</option>
                <option value={24}>24 / page</option>
              </select>
            </label>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={pagination.page <= 1}
              aria-label="Previous page"
              className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[13px] font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <RiArrowLeftSLine className="size-4" aria-hidden />
              Prev
            </button>

            <span className="px-2 text-[13px] text-[var(--muted-foreground)]">
              Page{" "}
              <strong className="font-medium text-[var(--foreground)]">
                {pagination.page}
              </strong>{" "}
              of{" "}
              <strong className="font-medium text-[var(--foreground)]">
                {Math.max(1, pagination.totalPages)}
              </strong>
            </span>

            <button
              type="button"
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              disabled={pagination.page >= pagination.totalPages}
              aria-label="Next page"
              className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[13px] font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Next
              <RiArrowRightSLine className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      )}

      {/* Create / Edit Class Modal */}
      {modalOpen && (
        <ClassFormModal
          key={editingClass?.id ?? "create"}
          editingClass={editingClass}
          onClose={() => setModalOpen(false)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
