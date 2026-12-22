import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zeta CV",
  description: "Tailored, ATS-safe A4 resume builder in English, French, and Arabic.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
