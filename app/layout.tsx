import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { ProfileProvider } from "@/components/profile/profile-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "AirWise AI", template: "%s · AirWise AI" },
  description: "An air-quality workspace for daily routines, indoor air and lower-emission choices.",
};

export const viewport: Viewport = { viewportFit: "cover", interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={GeistSans.variable}>
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <ProfileProvider>{children}</ProfileProvider>
      </body>
    </html>
  );
}
