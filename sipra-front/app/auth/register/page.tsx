"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  RiArrowRightLine,
  RiAwardLine,
  RiBookOpenLine,
  RiBuildingLine,
  RiCheckLine,
  RiGlobalLine,
  RiMailLine,
  RiPhoneLine,
  RiUser3Line,
} from "@remixicon/react";
import { AlertBanner, AuthShell } from "../../components/auth/AuthShell";
import { FormField } from "../../components/auth/FormField";
import { OtpInput } from "../../components/auth/OtpInput";
import { PhoneField } from "../../components/auth/PhoneField";
import axios from "axios";
import {
  normalizePhone,
  slugifySubdomain,
  validateEmailOptional,
  validatePassword,
  validateSubdomain,
  validateWhatsAppPhone,
} from "@/lib/validation";
import { api, getApiErrorMessage } from "@/lib/api";

type RegisterStep = 1 | 2 | 3 | 4;

interface RegisteredSummary {
  fullName: string;
  phone: string;
  email: string | null;
  brandName: string;
  subject: string;
  subdomain: string;
  qualifications: string | null;
}

const STEPS = [
  { id: 1 as const, label: "Account" },
  { id: 2 as const, label: "Verify OTP" },
  { id: 3 as const, label: "Teacher & Brand" },
];

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<RegisterStep>(1);

  // Step 1: Account fields
  const [fName, setFName] = useState("");
  const [lName, setLName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Step 2: 6-digit OTP
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);

  // Step 3: Teacher info & Tenant (subject, brand name, subdomain)
  const [qualifications, setQualifications] = useState("");
  const [nic, setNic] = useState("");
  const [bio, setBio] = useState("");
  const [subject, setSubject] = useState("");
  const [brandName, setBrandName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [subdomainTouched, setSubdomainTouched] = useState(false);

  const [availability, setAvailability] = useState<{
    checking: boolean;
    available: boolean | null;
    message: string | null;
  }>({ checking: false, available: null, message: null });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});
  const [banner, setBanner] = useState<{
    variant: "error" | "success" | "info";
    message: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [registeredSummary, setRegisteredSummary] =
    useState<RegisteredSummary | null>(null);

  // OTP resend cooldown
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // Live debounced availability check for brandName & subdomain in Step 3
  useEffect(() => {
    if (step !== 3) return;
    const cleanSub = subdomain.trim().toLowerCase();
    if (!cleanSub || validateSubdomain(cleanSub)) {
      return;
    }

    const handle = setTimeout(async () => {
      setAvailability({ checking: true, available: null, message: null });
      try {
        const { data: json } = await api.get<{
          data?: {
            reserved?: boolean;
            subdomainAvailable?: boolean;
            nameAvailable?: boolean;
          };
        }>("/tenants/check-availability", {
          params: {
            subdomain: cleanSub,
            ...(brandName.trim() ? { name: brandName.trim() } : {}),
          },
        });

        const data = json?.data;
        if (data?.reserved) {
          setAvailability({
            checking: false,
            available: false,
            message: "This subdomain is reserved.",
          });
        } else if (!data?.subdomainAvailable) {
          setAvailability({
            checking: false,
            available: false,
            message: "This subdomain is already taken.",
          });
        } else if (data?.nameAvailable === false) {
          setAvailability({
            checking: false,
            available: false,
            message: "This brand name is already taken.",
          });
        } else {
          setAvailability({
            checking: false,
            available: true,
            message: `${cleanSub}.sipra.lk is available`,
          });
        }
      } catch (err) {
        if (axios.isAxiosError(err) && err.response) {
          setAvailability({
            checking: false,
            available: false,
            message: getApiErrorMessage(err, "Invalid subdomain"),
          });
          return;
        }
        setAvailability({ checking: false, available: null, message: null });
      }
    }, 450);

    return () => clearTimeout(handle);
  }, [step, subdomain, brandName]);

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);

    const errors: Record<string, string | null> = {
      fName: !fName.trim() ? "First name is required." : null,
      lName: !lName.trim() ? "Last name is required." : null,
      phone: validateWhatsAppPhone(phone),
      email: validateEmailOptional(email),
      password: validatePassword(password),
      confirmPassword:
        !confirmPassword
          ? "Please confirm your password."
          : confirmPassword !== password
          ? "Passwords do not match."
          : null,
    };

    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    setLoading(true);
    try {
      const normalized = normalizePhone(phone);
      await api.post("/auth/register", {
        fName: fName.trim(),
        lName: lName.trim(),
        phone: normalized,
        ...(email.trim() ? { email: email.trim().toLowerCase() } : {}),
        password,
        channel: "whatsapp",
      });

      setCooldown(60);
      setStep(2);
      setBanner({
        variant: "success",
        message: `Account created! Enter the 6-digit code sent to ${normalized} on WhatsApp.`,
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message: getApiErrorMessage(
          err,
          "Registration failed.",
          "Network error during registration."
        ),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setBanner(null);
    setLoading(true);
    try {
      const normalized = normalizePhone(phone);
      await api.post("/auth/send-otp", {
        phone: normalized,
        channel: "whatsapp",
      });

      setCooldown(60);
      setBanner({
        variant: "info",
        message: `A new 6-digit OTP was sent to ${normalized}.`,
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message: getApiErrorMessage(
          err,
          "Failed to resend OTP.",
          "Network error while resending OTP."
        ),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);

    const otpErr = otp.trim().length !== 6 ? "Enter all 6 digits of your OTP." : null;
    setFieldErrors({ otp: otpErr });
    if (otpErr) return;

    setLoading(true);
    try {
      await api.post("/auth/verify-otp", {
        phone: normalizePhone(phone),
        otp: otp.trim(),
      });

      setStep(3);
      setFieldErrors({});
      setBanner({
        variant: "success",
        message: "WhatsApp verified! Complete your teacher profile and academy setup.",
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message: getApiErrorMessage(
          err,
          "OTP verification failed.",
          "Network error during OTP verification."
        ),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStep3Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);

    const subErr = validateSubdomain(subdomain);
    const errors: Record<string, string | null> = {
      subject: !subject.trim() ? "Subject is required." : null,
      brandName: !brandName.trim() ? "Brand / Academy name is required." : null,
      subdomain:
        subErr ||
        (availability.available === false ? availability.message || "Subdomain unavailable." : null),
    };

    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    setLoading(true);
    try {
      // 1. Register Teacher Profile (idempotent if already registered)
      try {
        await api.post("/teachers/register", {
          ...(qualifications.trim() ? { qualifications: qualifications.trim() } : {}),
          ...(nic.trim() ? { nic: nic.trim() } : {}),
          ...(bio.trim() ? { bio: bio.trim() } : {}),
        });
      } catch (teacherErr) {
        if (!axios.isAxiosError(teacherErr) || teacherErr.response?.status !== 409) {
          setBanner({
            variant: "error",
            message: getApiErrorMessage(
              teacherErr,
              "Failed to save teacher profile.",
              "Network error while setting up your workspace."
            ),
          });
          return;
        }
      }

      // 2. Register Tenant (Brand + Subject + Subdomain + JSON config)
      try {
        await api.post("/tenants", {
          name: brandName.trim(),
          subdomain: subdomain.trim().toLowerCase(),
          subject: subject.trim(),
        });
      } catch (tenantErr) {
        setBanner({
          variant: "error",
          message: getApiErrorMessage(
            tenantErr,
            "Failed to create academy workspace.",
            "Network error while setting up your workspace."
          ),
        });
        return;
      }

      setRegisteredSummary({
        fullName: `${fName.trim()} ${lName.trim()}`.trim(),
        phone: normalizePhone(phone),
        email: email.trim() ? email.trim().toLowerCase() : null,
        brandName: brandName.trim(),
        subject: subject.trim(),
        subdomain: subdomain.trim().toLowerCase(),
        qualifications: qualifications.trim() || null,
      });
      setBanner(null);
      setStep(4);
    } finally {
      setLoading(false);
    }
  };

  const stepIndicator = (
    <div className="grid grid-cols-3 gap-2">
      {STEPS.map((s) => {
        const active = step === s.id;
        const completed = step > s.id;
        return (
          <div
            key={s.id}
            className={`rounded-[8px] border px-3 py-2 flex items-center gap-2 text-[12px] font-medium transition-colors ${
              active
                ? "bg-[#FFF7ED] border-[#FED7AA] text-[#C2410C]"
                : completed
                ? "bg-[var(--success-background)] border-[var(--success-border)] text-[var(--success)]"
                : "bg-[var(--surface)] border-[var(--border)] text-[var(--muted-foreground)]"
            }`}
          >
            <span
              className={`h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-semibold tabular-nums shrink-0 ${
                active
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : completed
                  ? "bg-[var(--success)] text-white"
                  : "bg-[var(--surface-muted)] text-[var(--muted-foreground)]"
              }`}
            >
              {completed ? "✓" : s.id}
            </span>
            <span className="truncate">{s.label}</span>
          </div>
        );
      })}
    </div>
  );

  const titles: Record<RegisterStep, { title: string; subtitle: string }> = {
    1: {
      title: "Create your account",
      subtitle: "Register with your WhatsApp number to get started",
    },
    2: {
      title: "Verify your WhatsApp",
      subtitle: `Enter the 6-digit code sent to ${phone || "your WhatsApp"}`,
    },
    3: {
      title: "Teacher & Brand Setup",
      subtitle: "Configure your teaching profile and academy subdomain",
    },
    4: {
      title: "Registration Complete",
      subtitle: "Your teacher profile and academy workspace are ready",
    },
  };

  return (
    <AuthShell
      title={titles[step].title}
      subtitle={titles[step].subtitle}
      stepIndicator={stepIndicator}
      footer={
        step === 1 ? (
          <span>
            Already have an account?{" "}
            <Link
              href="/auth"
              className="font-medium text-[var(--primary)] hover:text-[var(--primary-hover)] transition-colors"
            >
              Sign in
            </Link>
          </span>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-5">
        {banner && <AlertBanner variant={banner.variant} message={banner.message} />}

        {step === 1 && (
          <form onSubmit={handleStep1Submit} className="flex flex-col gap-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="First Name"
                placeholder="Kasun"
                autoComplete="given-name"
                value={fName}
                onChange={(e) => setFName(e.target.value)}
                error={fieldErrors.fName}
              />
              <FormField
                label="Last Name"
                placeholder="Perera"
                autoComplete="family-name"
                value={lName}
                onChange={(e) => setLName(e.target.value)}
                error={fieldErrors.lName}
              />
            </div>

            <PhoneField
              id="register-phone"
              label="WhatsApp Number"
              placeholder="77 123 4567"
              value={phone}
              onChange={setPhone}
              error={fieldErrors.phone}
              hint="Select country code and enter your WhatsApp number"
            />

            <FormField
              label="Email Address"
              type="email"
              optional
              placeholder="kasun@example.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
            />

            <FormField
              label="Password"
              type="password"
              placeholder="Minimum 6 characters"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
            />

            <FormField
              label="Confirm Password"
              type="password"
              placeholder="Re-enter your password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={fieldErrors.confirmPassword}
            />

            <button
              type="submit"
              disabled={loading}
              className="mt-1 h-[42px] w-full rounded-[8px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] text-[14px] font-medium transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Creating account..." : "Continue to Verification"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleStep2Submit} className="flex flex-col gap-4" noValidate>
            <OtpInput
              value={otp}
              onChange={setOtp}
              disabled={loading}
              error={fieldErrors.otp}
            />

            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[var(--muted-foreground)]">Didn&apos;t receive the code?</span>
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={handleResendOtp}
                className="font-medium text-[var(--primary)] hover:text-[var(--primary-hover)] disabled:text-[var(--muted-foreground)] disabled:cursor-not-allowed cursor-pointer"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-1 h-[42px] w-full rounded-[8px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] text-[14px] font-medium transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setStep(1);
                setBanner(null);
              }}
              className="h-[40px] w-full rounded-[8px] bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--foreground)] text-[14px] font-medium transition-colors cursor-pointer"
            >
              Change WhatsApp Number
            </button>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleStep3Submit} className="flex flex-col gap-4" noValidate>
            <FormField
              label="Subject"
              placeholder="e.g. Combined Mathematics"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              error={fieldErrors.subject}
            />

            <FormField
              label="Brand / Academy Name"
              placeholder="e.g. Apex Academy"
              value={brandName}
              onChange={(e) => {
                const nextBrand = e.target.value;
                setBrandName(nextBrand);
                if (!subdomainTouched) {
                  const nextSub = slugifySubdomain(nextBrand);
                  setSubdomain(nextSub);
                  if (!nextSub || validateSubdomain(nextSub)) {
                    setAvailability({ checking: false, available: null, message: null });
                  }
                }
              }}
              error={fieldErrors.brandName}
            />

            <div className="flex flex-col gap-1.5">
              <FormField
                label="Subdomain"
                placeholder="apex-academy"
                value={subdomain}
                onChange={(e) => {
                  const nextSub = e.target.value.toLowerCase();
                  setSubdomainTouched(true);
                  setSubdomain(nextSub);
                  const cleanSub = nextSub.trim();
                  if (!cleanSub || validateSubdomain(cleanSub)) {
                    setAvailability({ checking: false, available: null, message: null });
                  }
                }}
                error={fieldErrors.subdomain}
              />
              {availability.checking && (
                <p className="text-[12px] text-[var(--muted-foreground)]">
                  Checking availability...
                </p>
              )}
              {!availability.checking && availability.message && (
                <p
                  className={`text-[12px] font-medium ${
                    availability.available
                      ? "text-[var(--success)]"
                      : "text-[var(--destructive)]"
                  }`}
                >
                  {availability.available ? "✓ " : "✕ "}
                  {availability.message}
                </p>
              )}
            </div>

            <div className="border-t border-[var(--border)] pt-4 mt-1 flex flex-col gap-4">
              <p className="text-[13px] font-medium text-[var(--subtle-foreground)]">
                Teacher Profile Details
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  label="Qualifications"
                  optional
                  placeholder="B.Sc., M.Ed."
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
                />
                <FormField
                  label="NIC Number"
                  optional
                  placeholder="951234567V"
                  value={nic}
                  onChange={(e) => setNic(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="teacher-bio"
                  className="text-[13px] font-medium leading-[1.4] text-[var(--foreground)]"
                >
                  Bio
                  <span className="ml-1.5 text-[12px] font-normal text-[var(--muted-foreground)]">
                    (Optional)
                  </span>
                </label>
                <textarea
                  id="teacher-bio"
                  placeholder="Briefly describe your teaching experience..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="min-h-[100px] w-full rounded-[8px] bg-[var(--surface)] border border-[var(--border)] p-3 text-[14px] text-[var(--foreground)] placeholder:text-[#A1A1AA] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[#F97316]/15 resize-y"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || availability.checking}
              className="mt-1 h-[42px] w-full rounded-[8px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] text-[14px] font-medium transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Setting up workspace..." : "Complete Registration"}
            </button>
          </form>
        )}

        {step === 4 && registeredSummary && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="flex flex-col gap-5"
          >
            {/* Animated success header */}
            <div className="flex flex-col items-center text-center gap-2.5 pt-1">
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 320,
                  damping: 20,
                  delay: 0.08,
                }}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--success-background)] border border-[var(--success-border)] text-[var(--success)]"
              >
                <RiCheckLine className="size-6" aria-hidden />
              </motion.div>
              <div>
                <h2 className="text-[17px] font-semibold text-[var(--foreground)]">
                  Welcome to SIPRA, {registeredSummary.fullName}!
                </h2>
                <p className="mt-0.5 text-[13px] text-[var(--muted-foreground)]">
                  Here is a summary of your registered account and academy details.
                </p>
              </div>
            </div>

            {/* Animated registered details list */}
            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--background)] divide-y divide-[var(--border)] overflow-hidden">
              {[
                {
                  icon: RiUser3Line,
                  label: "Full Name",
                  value: registeredSummary.fullName,
                },
                {
                  icon: RiPhoneLine,
                  label: "WhatsApp",
                  value: registeredSummary.phone,
                },
                ...(registeredSummary.email
                  ? [
                      {
                        icon: RiMailLine,
                        label: "Email",
                        value: registeredSummary.email,
                      },
                    ]
                  : []),
                {
                  icon: RiBuildingLine,
                  label: "Academy / Brand",
                  value: registeredSummary.brandName,
                },
                {
                  icon: RiBookOpenLine,
                  label: "Subject",
                  value: registeredSummary.subject,
                },
                {
                  icon: RiGlobalLine,
                  label: "Portal Subdomain",
                  value: `${registeredSummary.subdomain}.sipra.lk`,
                },
                ...(registeredSummary.qualifications
                  ? [
                      {
                        icon: RiAwardLine,
                        label: "Qualifications",
                        value: registeredSummary.qualifications,
                      },
                    ]
                  : []),
              ].map((row, idx) => {
                const Icon = row.icon;
                return (
                  <motion.div
                    key={row.label}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.25,
                      delay: 0.14 + idx * 0.05,
                      ease: "easeOut",
                    }}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]"
                  >
                    <span className="inline-flex items-center gap-2 text-[var(--muted-foreground)] shrink-0">
                      <Icon className="size-4" aria-hidden />
                      {row.label}
                    </span>
                    <span className="font-medium text-[var(--foreground)] text-end truncate">
                      {row.value}
                    </span>
                  </motion.div>
                );
              })}
            </div>

            {/* Redirect to Login button */}
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.45 }}
            >
              <button
                type="button"
                onClick={() => {
                  router.push("/auth");
                  router.refresh();
                }}
                className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] text-[14px] font-medium transition-colors cursor-pointer"
              >
                Go to Login Page
                <RiArrowRightLine className="size-4" aria-hidden />
              </button>
            </motion.div>
          </motion.div>
        )}
      </div>
    </AuthShell>
  );
}
