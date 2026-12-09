"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getApiErrorMessage } from "@/lib/api";
import { AlertBanner } from "./AuthShell";
import { AuthenticatedUser, LoginForm } from "./LoginForm";

export interface TenantTeacherDetails {
  id: string;
  fName: string;
  lName: string;
  role: string | null;
  profileImage: string | null;
  coverImage: string | null;
  qualifications: string | null;
  bio: string | null;
}

export interface TenantSubdomainDetails {
  id: string;
  name: string;
  subdomain: string;
  subject: string | null;
  status: string;
  teachers: TenantTeacherDetails[];
}

function getInitials(fName?: string, lName?: string): string {
  const first = fName?.trim().charAt(0) || "";
  const last = lName?.trim().charAt(0) || "";
  return (first + last).toUpperCase() || "S";
}

export function SubdomainLoginCard({ subdomain }: { subdomain: string }) {
  const router = useRouter();
  const [tenant, setTenant] = useState<TenantSubdomainDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadTenant() {
      setLoading(true);
      setError(null);
      try {
        const { data } = await api.get<{
          data?: { tenant?: TenantSubdomainDetails };
        }>(`/tenants/subdomain/${encodeURIComponent(subdomain)}`);

        if (!active) return;

        const fetched = data?.data?.tenant;
        if (!fetched) {
          setError("Academy not found for this subdomain.");
          return;
        }
        if (fetched.status !== "ACTIVE") {
          setError("This academy portal is currently unavailable.");
          return;
        }

        setTenant(fetched);

        // Attempt refresh-token auto-login if cookies are present
        try {
          const autoRes = await api.post<{
            data?: {
              authenticated?: boolean;
              user?: AuthenticatedUser | null;
            };
          }>("/auth/auto-login", {});

          if (!active) return;

          if (autoRes.data?.data?.authenticated) {
            const autoUser = autoRes.data.data.user ?? undefined;
            const isTeacherOrStaff = Boolean(
              autoUser?.teacher ||
                autoUser?.staff ||
                (autoUser?.id && fetched.teachers.some((t) => t.id === autoUser.id))
            );
            router.replace(isTeacherOrStaff ? "/workspace/t" : "/workspace/s");
            router.refresh();
            return;
          }
        } catch {
          // No valid session; show login form
        }
      } catch (err) {
        if (!active) return;
        setError(
          getApiErrorMessage(
            err,
            "Unable to load academy details.",
            "Network error while loading academy details."
          )
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTenant();
    return () => {
      active = false;
    };
  }, [subdomain, router]);

  const handleSuccess = (user?: AuthenticatedUser) => {
    const isTeacherOrStaff = Boolean(
      user?.teacher ||
        user?.staff ||
        (user?.id && tenant?.teachers.some((t) => t.id === user.id))
    );
    router.push(isTeacherOrStaff ? "/workspace/t" : "/workspace/s");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[var(--background)] flex flex-col justify-center items-center px-4 py-10">
        <div className="w-full max-w-[480px] bg-[var(--surface)] border border-[var(--border)] rounded-[16px] overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)] animate-pulse">
          <div className="h-32 bg-[var(--surface-muted)]" />
          <div className="p-6 flex flex-col gap-4">
            <div className="h-6 w-48 rounded bg-[var(--surface-muted)]" />
            <div className="h-4 w-32 rounded bg-[var(--surface-muted)]" />
            <div className="h-10 w-full rounded bg-[var(--surface-muted)] mt-2" />
            <div className="h-10 w-full rounded bg-[var(--surface-muted)]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <div className="min-h-screen w-full bg-[var(--background)] flex flex-col justify-center items-center px-4 py-10">
        <div className="w-full max-w-[460px] bg-[var(--surface)] border border-[var(--border)] rounded-[16px] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col gap-4">
          <AlertBanner
            variant="error"
            message={error || "Academy not found for this subdomain."}
          />
          <p className="text-[13px] text-[var(--muted-foreground)] text-center">
            Check the web address (<span className="font-mono">{subdomain}</span>) or
            contact your teacher.
          </p>
        </div>
      </div>
    );
  }

  const primaryTeacher =
    tenant.teachers.find((t) => t.role === "OWNER") || tenant.teachers[0] || null;
  const teacherFullName = primaryTeacher
    ? `${primaryTeacher.fName} ${primaryTeacher.lName}`.trim()
    : null;

  return (
    <div className="min-h-screen w-full bg-[var(--background)] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-[480px] flex flex-col gap-5">
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[16px] overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          {/* Cover Banner */}
          <div className="relative h-32 w-full bg-gradient-to-r from-[#f97316]/90 via-[#fb923c]/85 to-[#fdba74]/80">
            {primaryTeacher?.coverImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={primaryTeacher.coverImage}
                alt={`${tenant.name} cover`}
                className="h-full w-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/10 to-transparent" />
            <span className="absolute top-3 right-3 rounded-full bg-white/90 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-mono font-medium text-[var(--foreground)]">
              {tenant.subdomain}.sipra.lk
            </span>
          </div>

          {/* Teacher Avatar & Tenant Info */}
          <div className="px-6 pt-0 pb-5 border-b border-[var(--border)]">
            <div className="relative z-10 -mt-9 mb-3 flex items-end justify-between gap-3">
              <div className="relative z-10 h-[72px] w-[72px] rounded-[16px] border-[3px] border-[var(--surface)] bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center font-semibold text-[22px] shadow-sm overflow-hidden shrink-0">
                {primaryTeacher?.profileImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={primaryTeacher.profileImage}
                    alt={teacherFullName || tenant.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(primaryTeacher?.fName, primaryTeacher?.lName)
                )}
              </div>

              {tenant.subject && (
                <span className="inline-flex items-center rounded-full bg-[var(--surface-muted)] border border-[var(--border)] px-3 py-1 text-[12px] font-medium text-[var(--subtle-foreground)]">
                  {tenant.subject}
                </span>
              )}
            </div>

            <h1 className="text-[22px] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--foreground)]">
              {tenant.name}
            </h1>
            {teacherFullName && (
              <p className="mt-1 text-[14px] font-medium text-[var(--subtle-foreground)]">
                {teacherFullName}
              </p>
            )}

            {primaryTeacher?.qualifications && (
              <p className="mt-0.5 text-[12px] text-[var(--muted-foreground)]">
                {primaryTeacher.qualifications}
              </p>
            )}

            {primaryTeacher?.bio && (
              <p className="mt-2 text-[13px] leading-[1.5] text-[var(--muted-foreground)] line-clamp-3">
                {primaryTeacher.bio}
              </p>
            )}
          </div>

          {/* Universal Login Form (all users) */}
          <div className="p-6 flex flex-col gap-4">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-[16px] font-semibold text-[var(--foreground)]">
                Sign in to {tenant.name}
              </h2>
              <p className="text-[13px] text-[var(--muted-foreground)]">
                Enter your WhatsApp number to sign in as a student, teacher, or staff member
              </p>
            </div>

            <LoginForm
              phoneIdPrefix="subdomain-login"
              onSuccess={handleSuccess}
            />
          </div>
        </div>

        <p className="text-center text-[12px] text-[var(--muted-foreground)]">
          Powered by <span className="font-medium text-[var(--foreground)]">SIPRA</span>
        </p>
      </div>
    </div>
  );
}
