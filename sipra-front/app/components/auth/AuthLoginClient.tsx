"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { setGlobalSubdomain } from "@/lib/subdomain";
import { AuthShell } from "./AuthShell";
import { AuthenticatedUser, LoginForm } from "./LoginForm";
import { SubdomainLoginCard } from "./SubdomainLoginCard";

export function AuthLoginClient({
  initialSubdomain,
}: {
  initialSubdomain: string | null;
}) {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(!initialSubdomain);

  useEffect(() => {
    setGlobalSubdomain(initialSubdomain);
  }, [initialSubdomain]);

  useEffect(() => {
    if (initialSubdomain) return;
    let active = true;

    async function tryAutoLogin() {
      try {
        const { data } = await api.post<{
          data?: {
            authenticated?: boolean;
            user?: AuthenticatedUser | null;
          };
        }>("/auth/auto-login", {});

        if (!active) return;

        if (data?.data?.authenticated) {
          const user = data.data.user;
          const isStudentOnly = Boolean(
            user?.student && !user?.teacher && !user?.staff
          );
          router.replace(isStudentOnly ? "/workspace/s" : "/workspace/t");
          router.refresh();
          return;
        }
      } catch {
        // No valid session; show login form
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    tryAutoLogin();
    return () => {
      active = false;
    };
  }, [initialSubdomain, router]);

  if (initialSubdomain) {
    return <SubdomainLoginCard subdomain={initialSubdomain} />;
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in with teacher WhatsApp number and password or one-time code"
      footer={
        <span>
          New to SIPRA?{" "}
          <Link
            href="/auth/register"
            className="font-medium text-[var(--primary)] hover:text-[var(--primary-hover)] transition-colors"
          >
            Create an account
          </Link>
        </span>
      }
    >
      {checkingSession ? (
        <div className="py-8 flex flex-col items-center justify-center gap-3 text-[13px] text-[var(--muted-foreground)]">
          <div className="h-5 w-5 rounded-full border-2 border-[var(--border-strong)] border-t-[var(--primary)] animate-spin" />
          <span>Checking your session...</span>
        </div>
      ) : (
        <LoginForm
          phoneIdPrefix="teacher-login"
          onSuccess={() => {
            router.push("/workspace/t");
            router.refresh();
          }}
        />
      )}
    </AuthShell>
  );
}
