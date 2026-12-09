import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter, JetBrains_Mono, Noto_Sans_Sinhala } from "next/font/google";
import { SubdomainServerLogger } from "./components/SubdomainServerLogger";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const notoSansSinhala = Noto_Sans_Sinhala({
  variable: "--font-noto-sinhala",
  subsets: ["sinhala"],
  weight: ["400", "500", "600"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "SIPRA — Learning Platform",
  description: "SIPRA Teacher & Student Workspace",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoSansSinhala.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)]"
      >
        <Suspense fallback={null}>
          <SubdomainServerLogger />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
