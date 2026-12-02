"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertBanner, AuthShell } from "../components/auth/AuthShell";
import { FormField } from "../components/auth/FormField";
import { OtpInput } from "../components/auth/OtpInput";
import { PhoneField } from "../components/auth/PhoneField";
import {
  normalizePhone,
  validatePassword,
  validateWhatsAppPhone,
} from "@/lib/validation";
import { api, getApiErrorMessage } from "@/lib/api";

type LoginMode = "password" | "otp";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<LoginMode>("password");

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});
  const [banner, setBanner] = useState<{
    variant: "error" | "success" | "info";
    message: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);

    const phoneErr = validateWhatsAppPhone(phone);
    const passErr = validatePassword(password);
    setFieldErrors({ phone: phoneErr, password: passErr });

    if (phoneErr || passErr) return;

    setLoading(true);
    try {
      await api.post("/auth/login", {
        identifier: normalizePhone(phone),
        password,
      });

      router.push("/workspace/t");
      router.refresh();
    } catch (err) {
      setBanner({
        variant: "error",
        message: getApiErrorMessage(
          err,
          "Unable to sign in. Please check your credentials.",
          "Network error. Please ensure the server is running."
        ),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendOneTimeCode = async () => {
    setBanner(null);
    const phoneErr = validateWhatsAppPhone(phone);
    setFieldErrors({ phone: phoneErr });
    if (phoneErr) return;

    setLoading(true);
    try {
      await api.post("/auth/send-otp", {
        phone: normalizePhone(phone),
        channel: "whatsapp",
      });

      setOtpSent(true);
      setCooldown(60);
      setBanner({
        variant: "success",
        message: `A 6-digit one-time code was sent to ${normalizePhone(phone)} via WhatsApp.`,
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message: getApiErrorMessage(
          err,
          "Failed to send one-time code.",
          "Network error while sending one-time code."
        ),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOtpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);

    const phoneErr = validateWhatsAppPhone(phone);
    const otpErr = otp.trim().length !== 6 ? "Enter the 6-digit verification code." : null;
    setFieldErrors({ phone: phoneErr, otp: otpErr });

    if (phoneErr || otpErr) return;

    setLoading(true);
    try {
      await api.post("/auth/login-otp", {
        identifier: normalizePhone(phone),
        otp: otp.trim(),
      });

      router.push("/workspace/t");
      router.refresh();
    } catch (err) {
      setBanner({
        variant: "error",
        message: getApiErrorMessage(
          err,
          "Invalid or expired one-time code.",
          "Network error while verifying one-time code."
        ),
      });
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (nextMode: LoginMode) => {
    setMode(nextMode);
    setBanner(null);
    setFieldErrors({});
    setOtp("");
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle={
        mode === "password"
          ? "Sign in with your WhatsApp number and password"
          : "Sign in using a 6-digit WhatsApp one-time code"
      }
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
      <div className="flex flex-col gap-5">
        {banner && <AlertBanner variant={banner.variant} message={banner.message} />}

        {mode === "password" ? (
          <form onSubmit={handlePasswordLogin} className="flex flex-col gap-4" noValidate>
            <PhoneField
              id="login-password-phone"
              label="WhatsApp Number"
              placeholder="77 123 4567"
              value={phone}
              onChange={setPhone}
              error={fieldErrors.phone}
              hint="Select country code and enter your WhatsApp number"
            />

            <FormField
              label="Password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
            />

            <button
              type="submit"
              disabled={loading}
              className="mt-1 h-[42px] w-full rounded-[8px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] text-[14px] font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[var(--border)]" />
              <span className="mx-3 text-[12px] text-[var(--muted-foreground)]">or</span>
              <div className="flex-grow border-t border-[var(--border)]" />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => switchMode("otp")}
              className="h-[40px] w-full rounded-[8px] bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--foreground)] text-[14px] font-medium transition-colors cursor-pointer"
            >
              Login with One-Time Code
            </button>
          </form>
        ) : (
          <form onSubmit={handleOtpLogin} className="flex flex-col gap-4" noValidate>
            <PhoneField
              id="login-otp-phone"
              label="WhatsApp Number"
              placeholder="77 123 4567"
              value={phone}
              onChange={setPhone}
              error={fieldErrors.phone}
              hint="We will send a 6-digit code to this WhatsApp number"
            />

            {!otpSent ? (
              <button
                type="button"
                disabled={loading}
                onClick={handleSendOneTimeCode}
                className="h-[42px] w-full rounded-[8px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] text-[14px] font-medium transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? "Sending code..." : "Send One-Time Code"}
              </button>
            ) : (
              <>
                <OtpInput
                  value={otp}
                  onChange={setOtp}
                  disabled={loading}
                  error={fieldErrors.otp}
                />

                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[var(--muted-foreground)]">Didn&apos;t receive it?</span>
                  <button
                    type="button"
                    disabled={cooldown > 0 || loading}
                    onClick={handleSendOneTimeCode}
                    className="font-medium text-[var(--primary)] hover:text-[var(--primary-hover)] disabled:text-[var(--muted-foreground)] disabled:cursor-not-allowed cursor-pointer"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="h-[42px] w-full rounded-[8px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] text-[14px] font-medium transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {loading ? "Verifying..." : "Verify & Sign in"}
                </button>
              </>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={() => switchMode("password")}
              className="h-[40px] w-full rounded-[8px] bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--foreground)] text-[14px] font-medium transition-colors cursor-pointer"
            >
              Back to Password Login
            </button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
