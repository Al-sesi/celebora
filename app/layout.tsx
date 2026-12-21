import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/lib/site";
import { DEFAULT_HOMEPAGE_DESCRIPTION, DEFAULT_SITE_TITLE } from "@/lib/seo-config";
import { resolveShareImage } from "@/lib/seo";
import { getSeoConfig } from "@/lib/seo-server";
import { PwaProvider } from "@/components/pwa/PwaProvider";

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
    manifest: "/manifest.webmanifest",
    applicationName: config.organisationName || siteConfig.name,
    appleWebApp: {
      capable: true,
      title: siteConfig.name,
      statusBarStyle: "default",
      startupImage: [
        { url: "/splash/iphone-1290x2796.png", media: "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)" },
        { url: "/splash/iphone-1179x2556.png", media: "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3)" },
        { url: "/splash/iphone-1170x2532.png", media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)" },
        { url: "/splash/iphone-1284x2778.png", media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3)" },
        { url: "/splash/iphone-750x1334.png", media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2)" },
        { url: "/splash/ipad-1536x2048.png", media: "(device-width: 768px) and (device-height: 1024px) and (-webkit-device-pixel-ratio: 2)" },
        { url: "/splash/ipad-2048x2732.png", media: "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2)" },
      ],
    },
    icons: {
      icon: [
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/icons/icon-96.png", sizes: "96x96", type: "image/png" },
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
      shortcut: ["/icons/icon-192.png"],
    },
    other: {
      "mobile-web-app-capable": "yes",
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
        <PwaProvider>{children}</PwaProvider>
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
