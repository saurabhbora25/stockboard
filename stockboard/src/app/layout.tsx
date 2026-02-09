import type { Metadata } from "next";
import { Tilt_Neon } from "next/font/google";
import "./globals.css";

const tiltNeon = Tilt_Neon({
  variable: "--font-tilt-neon",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "StockBoard - Infinite Research Canvas for Investors",
  description: "Store, connect, and retrieve your investing notes and screenshots on an infinite canvas. Organize stock research visually.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${tiltNeon.variable} font-sans antialiased`}
        style={{ fontFamily: 'var(--font-tilt-neon), sans-serif' }}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
