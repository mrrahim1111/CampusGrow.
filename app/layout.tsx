import type { Metadata, Viewport } from "next";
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

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F6FAF8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
