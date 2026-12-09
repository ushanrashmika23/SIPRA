"use client";

import React, { useEffect, useState } from "react";
import { RiCloseLine } from "@remixicon/react";
import { api, getApiErrorMessage } from "@/lib/api";
import { AlertBanner } from "@/app/components/auth/AuthShell";
import type { ClassItem } from "./types";

interface ClassFormModalProps {
  editingClass: ClassItem | null;
  onClose: () => void;
  onSaved: (saved: ClassItem, mode: "create" | "edit") => void;
}

export function ClassFormModal({
  editingClass,
  onClose,
  onSaved,
}: ClassFormModalProps) {
  const isEdit = Boolean(editingClass);

  const [name, setName] = useState(editingClass?.name ?? "");
  const [description, setDescription] = useState(editingClass?.description ?? "");
  const [classFee, setClassFee] = useState(
    editingClass?.class_fee !== undefined ? String(editingClass.class_fee) : "0"
  );
  const [isActive, setIsActive] = useState(editingClass ? editingClass.is_active : true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [submitting, onClose]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Class name is required.");
      return;
    }

    const parsedFee = classFee.trim() === "" ? 0 : Number(classFee);
    if (!Number.isFinite(parsedFee) || parsedFee < 0) {
      setError("Class fee must be a valid non-negative amount.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const payload = {
        name: trimmedName,
        description: description.trim() || null,
        class_fee: parsedFee,
        is_active: isActive,
      };

      const response = isEdit && editingClass
        ? await api.patch<{ data?: { class?: ClassItem } }>(
            `/classes/${encodeURIComponent(editingClass.id)}`,
            payload
          )
        : await api.post<{ data?: { class?: ClassItem } }>("/classes", payload);

      const saved = response.data?.data?.class;
      if (!saved) {
        setError("Unexpected response from server.");
        return;
      }

      onSaved(saved, isEdit ? "edit" : "create");
      onClose();
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          isEdit ? "Failed to update class." : "Failed to create class.",
          "Network error while saving class."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="class-modal-title"
    >
      <button
        type="button"
        aria-label="Close modal backdrop"
        onClick={() => !submitting && onClose()}
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
      />

      <div className="relative z-10 w-full max-w-[500px] rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <div>
            <h2
              id="class-modal-title"
              className="text-[18px] font-semibold text-[var(--foreground)]"
            >
              {isEdit ? "Edit Class" : "Add New Class"}
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--muted-foreground)]">
              {isEdit
                ? "Update class details and availability."
                : "Create a new class in your academy."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RiCloseLine className="size-5" aria-hidden />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-6">
          {error && <AlertBanner variant="error" message={error} />}

          <div className="flex flex-col gap-2">
            <label
              htmlFor="class-name"
              className="text-[13px] font-medium text-[var(--foreground)]"
            >
              Class Name <span className="text-[var(--destructive)]">*</span>
            </label>
            <input
              id="class-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Grade 11 Physics — Theory"
              maxLength={120}
              required
              autoFocus
              className="h-10 w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-[14px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15 transition-colors"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="class-fee"
              className="text-[13px] font-medium text-[var(--foreground)]"
            >
              Class Fee (LKR)
            </label>
            <input
              id="class-fee"
              type="number"
              min="0"
              step="0.01"
              value={classFee}
              onChange={(e) => setClassFee(e.target.value)}
              placeholder="0.00"
              className="h-10 w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-[14px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15 transition-colors"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="class-description"
              className="text-[13px] font-medium text-[var(--foreground)]"
            >
              Description
            </label>
            <textarea
              id="class-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional summary of syllabus, schedule, or target batch..."
              rows={3}
              className="min-h-[100px] w-full resize-y rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15 transition-colors"
            />
          </div>

          <label className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--background)] px-3.5 py-3 cursor-pointer">
            <div className="flex flex-col">
              <span className="text-[13px] font-medium text-[var(--foreground)]">
                Active Class
              </span>
              <span className="text-[12px] text-[var(--muted-foreground)]">
                Active classes are visible for student enrollment.
              </span>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary)] cursor-pointer"
            />
          </label>

          <div className="mt-2 flex items-center justify-end gap-2.5 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-[8px] bg-[var(--primary)] px-4 text-[14px] font-medium text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? isEdit
                  ? "Saving..."
                  : "Creating..."
                : isEdit
                ? "Save Changes"
                : "Create Class"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
