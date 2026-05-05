import type { Metadata } from "next";
import { APP_IDENTITY } from "@/lib/appIdentity";
import "./globals.css";

export const metadata: Metadata = {
  title: `${APP_IDENTITY.productName} — ${APP_IDENTITY.studioName}`,
  description: `${APP_IDENTITY.takeoverNote} Make better music, faster.`,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
