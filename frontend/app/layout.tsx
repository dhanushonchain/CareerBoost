import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareerBoost | Discover your capabilities",
  description: "Discover your capabilities. Build your skills. Accelerate your career.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
