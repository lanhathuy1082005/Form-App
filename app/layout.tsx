import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Form App",
  description: "Next.js auth example with protected routes",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
