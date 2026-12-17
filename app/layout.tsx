import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/lib/site";
import { DEFAULT_HOMEPAGE_DESCRIPTION, DEFAULT_SITE_TITLE } from "@/lib/seo-config";
import { resolveShareImage } from "@/lib/seo";
import { getSeoConfig } from "@/lib/seo-server";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const fontVariables = [fraunces.variable, manrope.variable].join(" ");

export async function generateMetadata(): Promise<Metadata> {
  const config = await getSeoConfig();
  const title = config.homepageTitle || DEFAULT_SITE_TITLE;
  const description = config.homepageDescription || DEFAULT_HOMEPAGE_DESCRIPTION;
  const shareImage = resolveShareImage(undefined, config);
  const googleVerification = (config.googleSiteVerification || process.env.GOOGLE_SITE_VERIFICATION || "").trim();
  const bingVerification = (config.bingSiteVerification || process.env.BING_SITE_VERIFICATION || "").trim();

  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: title,
      template: `%s · ${config.organisationName || siteConfig.name}`,
    },
    description,
    keywords: [
      "celebration website",
      "wedding website",
      "birthday website",
      "digital invitation",
      "event website builder",
      "naming ceremony website",
      "graduation website",
      "anniversary website",
    ],
    openGraph: {
      type: "website",
      siteName: config.organisationName || siteConfig.name,
      title,
      description,
      url: siteConfig.url,
      images: [{ url: shareImage, width: 1200, height: 630, alt: config.organisationName || siteConfig.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImage],
    },
    ...(googleVerification || bingVerification
      ? {
          verification: {
            ...(googleVerification ? { google: googleVerification } : {}),
            ...(bingVerification ? { other: { "msvalidate.01": bingVerification } } : {}),
          },
        }
      : {}),
    icons: {
      icon: "/icon.svg",
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#fbf8f3",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const gaId = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "").trim();
  const gaEnabled = /^G-[A-Z0-9]{4,20}$/i.test(gaId);
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-ivory">
        {children}
        {gaEnabled ? (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', '${gaId}');`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
