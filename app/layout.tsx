import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareerBoost — Capability Profiling & Role Fit",
  description:
    "Extract explicit and inferred skills from your resume, map dependencies in a skill graph, score role fit, and practice rubric-graded gap interviews.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-accent/25 selection:text-foreground">
        {children}
      </body>
    </html>
  );
}
