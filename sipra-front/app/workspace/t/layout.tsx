import type { Metadata } from "next";
import { Suspense } from "react";
import { TeacherWorkspaceShell } from "@/app/components/workspace/TeacherWorkspaceShell";

export const metadata: Metadata = {
  title: "Teacher Workspace — SIPRA",
  description: "Manage classes, students, schedules, and academy settings in SIPRA.",
};

export default function TeacherWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <TeacherWorkspaceShell>{children}</TeacherWorkspaceShell>
    </Suspense>
  );
}
