import type { Metadata } from "next";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: "CampusGrow — Grow Beyond the Classroom.",
  description:
    "Your personal learning companion for your engineering journey. Structured CS learning, AI Mentor, and Project Hub.",
  icons: {
    icon: "/brand/campusgrow-icon.jpg",
    apple: "/brand/campusgrow-icon.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
