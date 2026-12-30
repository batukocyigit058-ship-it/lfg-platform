import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import CookieBanner from "@/components/CookieBanner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const GTM_ID = "GTM-5C5J258Z";
const GA_MEASUREMENT_ID = "G-V64NJETZH3";

export const metadata: Metadata = {
  metadataBase: new URL("https://realnightduo.com"),
  title: "RND — RealNightDuo | Oyun Arkadaşı Bul",
  description:
    "Ücretsiz ve para dönmeyen oyun arkadaşı bulma platformu. Sohbet odalarına katıl, anlaş ve oyunda ekle.",
  keywords: [
    "real night duo",
    "realnightduo",
    "rnd",
    "oyun arkadaşı bul",
    "lfg türkiye",
    "duo bul",
  ],
  icons: {
    icon: "/rnd-logo.png",
    shortcut: "/rnd-logo.png",
    apple: "/rnd-logo.png",
  },
  openGraph: {
    title: "RND — RealNightDuo | Oyun Arkadaşı Bul",
    description:
      "Ücretsiz ve para dönmeyen oyun arkadaşı bulma platformu. Sohbet odalarına katıl, anlaş ve oyunda ekle.",
    url: "https://realnightduo.com",
    siteName: "RealNightDuo",
    images: [
      {
        url: "/rnd-logo.png",
        width: 512,
        height: 512,
        alt: "RealNightDuo Logo",
      },
    ],
    locale: "tr_TR",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Script id="gtm-script" strategy="afterInteractive">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${GTM_ID}');
          `}
        </Script>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <Script id="ga4-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_MEASUREMENT_ID}');
          `}
        </Script>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}