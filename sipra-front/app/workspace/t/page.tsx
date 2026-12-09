import React from "react";
import Link from "next/link";
import {
  RiBookOpenLine,
  RiCalendarLine,
  RiGroupLine,
  RiSettings4Line,
} from "@remixicon/react";

const QUICK_LINKS = [
  {
    title: "Classes",
    description: "Create and manage active courses, subjects, and class status.",
    href: "/workspace/t/classes",
    icon: RiBookOpenLine,
  },
  {
    title: "Students",
    description: "Enroll students, manage multi-class rosters, and track status.",
    href: "/workspace/t/students",
    icon: RiGroupLine,
  },
  {
    title: "Schedule",
    description: "View upcoming lessons and weekly class timetable.",
    href: "/workspace/t/schedule",
    icon: RiCalendarLine,
  },
  {
    title: "Academy Settings",
    description: "Configure your subdomain, branding, and trial/subscription plan.",
    href: "/workspace/t/settings",
    icon: RiSettings4Line,
  },
];

export default function TeacherWorkspaceHome() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[var(--foreground)]">
          Teacher Workspace
        </h2>
        <p className="mt-1 text-[14px] text-[var(--muted-foreground)]">
          Manage your academy, classes, and student enrollments from one place.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {QUICK_LINKS.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#FFF7ED] text-[var(--primary)]">
                <Icon className="size-5" aria-hidden />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-[15px] font-semibold text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors">
                  {card.title}
                </h3>
                <p className="text-[13px] leading-[1.45] text-[var(--muted-foreground)]">
                  {card.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
