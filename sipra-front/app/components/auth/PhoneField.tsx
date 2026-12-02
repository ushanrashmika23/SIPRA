"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { COUNTRY_CODES, CountryCode, DEFAULT_COUNTRY } from "@/lib/countryCodes";

interface PhoneFieldProps {
  label: string;
  value: string;
  onChange: (fullPhone: string) => void;
  error?: string | null;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
}

/**
 * Splits a stored E.164 value (if any) into matching CountryCode and local digits.
 */
function parseInitialPhone(value: string): { country: CountryCode; local: string } {
  if (value && value.startsWith("+")) {
    // Match longest dialCode first so +971 beats +9, +1, etc.
    const sorted = [...COUNTRY_CODES].sort(
      (a, b) => b.dialCode.length - a.dialCode.length
    );
    const matched = sorted.find((c) => value.startsWith(c.dialCode));
    if (matched) {
      return {
        country: matched,
        local: value.slice(matched.dialCode.length),
      };
    }
  }
  return { country: DEFAULT_COUNTRY, local: value.replace(/^\+/, "") };
}

export function PhoneField({
  label,
  value,
  onChange,
  error,
  hint,
  placeholder = "77 123 4567",
  disabled = false,
  id,
}: PhoneFieldProps) {
  const initial = parseInitialPhone(value);
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(initial.country);
  const [localInput, setLocalInput] = useState<string>(initial.local);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const inputId = id || label.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 0);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return COUNTRY_CODES;
    return COUNTRY_CODES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.iso.toLowerCase().includes(q)
    );
  }, [search]);

  const emitFullPhone = (country: CountryCode, rawLocal: string) => {
    const digits = rawLocal.replace(/[^\d]/g, "").replace(/^0+/, "");
    onChange(digits ? `${country.dialCode}${digits}` : "");
  };

  const handleLocalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;

    // If user pastes a full E.164 number (e.g. +94771234567), auto-detect country code
    if (raw.trim().startsWith("+")) {
      const parsed = parseInitialPhone(raw.trim().replace(/[\s\-()]/g, ""));
      setSelectedCountry(parsed.country);
      setLocalInput(parsed.local);
      emitFullPhone(parsed.country, parsed.local);
      return;
    }

    setLocalInput(raw);
    emitFullPhone(selectedCountry, raw);
  };

  const handleSelectCountry = (country: CountryCode) => {
    setSelectedCountry(country);
    setOpen(false);
    setSearch("");
    emitFullPhone(country, localInput);
  };

  return (
    <div ref={containerRef} className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label
          htmlFor={inputId}
          className="text-[13px] font-medium leading-[1.4] text-[var(--foreground)]"
        >
          {label}
        </label>
      </div>

      <div className="relative flex items-center">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={open}
          className={`h-[40px] px-2.5 flex items-center gap-1.5 bg-[var(--surface-muted)] hover:bg-[var(--surface-hover)] border border-r-0 rounded-l-[8px] text-[13px] font-medium text-[var(--foreground)] transition-colors shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
            error ? "border-[var(--destructive)]" : "border-[var(--border)]"
          }`}
        >
          <span className="text-[15px] leading-none" aria-hidden="true">
            {selectedCountry.flag}
          </span>
          <span className="font-mono text-[13px]">{selectedCountry.dialCode}</span>
          <svg
            className={`w-3.5 h-3.5 text-[var(--muted-foreground)] transition-transform ${
              open ? "rotate-180" : ""
            }`}
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        <input
          id={inputId}
          type="tel"
          autoComplete="tel-national"
          placeholder={placeholder}
          disabled={disabled}
          value={localInput}
          onChange={handleLocalChange}
          className={`h-[40px] w-full bg-[var(--surface)] border rounded-r-[8px] text-[14px] text-[var(--foreground)] placeholder:text-[#A1A1AA] px-3 transition-colors outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[#F97316]/15 disabled:bg-[var(--surface-muted)] disabled:cursor-not-allowed ${
            error ? "border-[var(--destructive)]" : "border-[var(--border)]"
          }`}
        />

        {open && (
          <div
            role="listbox"
            className="absolute left-0 top-[44px] z-50 w-full max-w-[300px] rounded-[8px] border border-[var(--border)] bg-[var(--surface)] shadow-lg overflow-hidden"
          >
            <div className="p-2 border-b border-[var(--border)]">
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country or code..."
                className="h-[34px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 text-[13px] text-[var(--foreground)] placeholder:text-[#A1A1AA] outline-none focus:border-[var(--primary)]"
              />
            </div>

            <div className="max-h-[220px] overflow-y-auto py-1">
              {filteredCountries.length === 0 ? (
                <div className="px-3 py-2 text-[12px] text-[var(--muted-foreground)]">
                  No matching country
                </div>
              ) : (
                filteredCountries.map((country) => {
                  const isSelected =
                    country.iso === selectedCountry.iso &&
                    country.dialCode === selectedCountry.dialCode;
                  return (
                    <button
                      key={`${country.iso}-${country.dialCode}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectCountry(country)}
                      className={`w-full px-3 py-2 flex items-center justify-between text-left text-[13px] transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[var(--surface-muted)] font-medium text-[var(--primary)]"
                          : "text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span className="text-[15px] leading-none" aria-hidden="true">
                          {country.flag}
                        </span>
                        <span className="truncate">{country.name}</span>
                      </span>
                      <span className="font-mono text-[12px] text-[var(--muted-foreground)] ml-2 shrink-0">
                        {country.dialCode}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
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
