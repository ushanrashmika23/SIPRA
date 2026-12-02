import React from "react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  stepIndicator?: React.ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  stepIndicator,
}: AuthShellProps) {
  return (
    <div className="min-h-screen w-full bg-[var(--background)] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-[460px] flex flex-col gap-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="h-11 w-11 rounded-[12px] bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center font-semibold text-[18px] shadow-xs">
            S
          </div>
          <div className="flex flex-col gap-1 mt-1">
            <h1 className="text-[28px] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--foreground)]">
              {title}
            </h1>
            <p className="text-[14px] leading-[1.5] text-[var(--muted-foreground)]">
              {subtitle}
            </p>
          </div>
        </div>

        {stepIndicator}

        {/* Main Card */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[16px] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          {children}
        </div>

        {footer && (
          <div className="text-center text-[13px] text-[var(--muted-foreground)]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

interface AlertBannerProps {
  variant: "error" | "success" | "info";
  message: string;
}

export function AlertBanner({ variant, message }: AlertBannerProps) {
  const styles = {
    error:
      "bg-[var(--destructive-background)] text-[var(--destructive)] border-[var(--destructive-border)]",
    success:
      "bg-[var(--success-background)] text-[var(--success)] border-[var(--success-border)]",
    info: "bg-[var(--info-background)] text-[var(--info)] border-[var(--info-border)]",
  }[variant];

  return (
    <div
      role="alert"
      className={`rounded-[8px] border px-3.5 py-2.5 text-[13px] leading-[1.45] flex items-start gap-2 ${styles}`}
    >
      <span className="font-semibold shrink-0">
        {variant === "error" ? "!" : variant === "success" ? "✓" : "i"}
      </span>
      <span>{message}</span>
    </div>
  );
}
