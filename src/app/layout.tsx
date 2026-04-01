import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "DomainFolio - Domain Investment Platform",
  description: "Track, value, and discover domain name investments",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background antialiased font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
