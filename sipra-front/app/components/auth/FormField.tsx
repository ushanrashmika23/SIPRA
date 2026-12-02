"use client";

import React, { useState } from "react";

interface FormFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string | null;
  hint?: string;
  optional?: boolean;
  prefixText?: string;
}

export function FormField({
  label,
  error,
  hint,
  optional,
  prefixText,
  type = "text",
  id,
  className = "",
  ...props
}: FormFieldProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword && showPassword ? "text" : type;
  const inputId = id || label.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label
          htmlFor={inputId}
          className="text-[13px] font-medium leading-[1.4] text-[var(--foreground)]"
        >
          {label}
          {optional && (
            <span className="ml-1.5 text-[12px] font-normal text-[var(--muted-foreground)]">
              (Optional)
            </span>
          )}
        </label>
      </div>

      <div className="relative flex items-center">
        {prefixText && (
          <span className="h-[40px] px-3 flex items-center bg-[var(--surface-muted)] border border-r-0 border-[var(--border)] rounded-l-[8px] text-[13px] font-mono text-[var(--muted-foreground)] select-none">
            {prefixText}
          </span>
        )}
        <input
          id={inputId}
          type={resolvedType}
          className={`h-[40px] w-full bg-[var(--surface)] border text-[14px] text-[var(--foreground)] placeholder:text-[#A1A1AA] px-3 transition-colors outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[#F97316]/15 disabled:bg-[var(--surface-muted)] disabled:cursor-not-allowed ${
            prefixText ? "rounded-r-[8px]" : "rounded-[8px]"
          } ${isPassword ? "pr-16" : ""} ${
            error ? "border-[var(--destructive)]" : "border-[var(--border)]"
          } ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-2.5 text-[12px] font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] px-1.5 py-1 rounded"
            tabIndex={-1}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        )}
      </div>

      {error ? (
        <p className="text-[12px] text-[var(--destructive)] leading-[1.4]">{error}</p>
      ) : hint ? (
        <p className="text-[12px] text-[var(--muted-foreground)] leading-[1.4]">{hint}</p>
      ) : null}
    </div>
  );
}
