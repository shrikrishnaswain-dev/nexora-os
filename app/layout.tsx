import type { Metadata } from "next";
import "./globals.css";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export const metadata: Metadata = {
  title: "NEXORA — Personal Liquid Glass Workspace",
  description:
    "A calm, fluid personal productivity workspace uniting NOVA AI, LIFE, and MINDX.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full bg-[#080B18] text-slate-50 selection:bg-violet-500/30 selection:text-white">
        <WorkspaceShell>{children}</WorkspaceShell>
      </body>
    </html>
  );
}
