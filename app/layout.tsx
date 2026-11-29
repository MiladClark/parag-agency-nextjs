import { ContactProvider } from "@/components/contact/ContactProvider";
import type { Metadata } from "next";
import "./globals.css";
import "@/components/site-status/site-status.css";
import "@/components/layout/boot-loader.css";
import { AppShell } from "@/components/layout/AppShell";
import { BOOT_SCRIPT, BootLoader } from "@/components/layout/BootLoader";
import { PageFlip } from "@/components/layout/PageFlip";
import { CmsSiteIntegrations } from "@/components/seo/CmsSiteIntegrations";
import { buildVerification, DEFAULT_OG_IMAGE, LOCALE, SITE_NAME, SITE_URL } from "@/lib/seo";
import { getSiteSettings } from "@/lib/siteSettings";
import { themeInitScript } from "@/lib/theme";
import { SiteStatus } from "@/components/site-status/SiteStatus";

// Site-level structured data: who publishes this, and how to search it. Emitted
// once from the root layout so every page inherits it.
const siteJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/logo-mark.svg`,
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    inLanguage: "fa-IR",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/blog?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  },
];

// Root metadata inherits CMS indexing, keywords and ownership verification.
// Page-level metadata merges on top via generateMetadata / buildMetadata.
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const keywords = settings.seo.primaryKeyword
    ? [settings.seo.primaryKeyword]
    : undefined;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: "پاراگ | آژانس دیجیتال مارکتینگ",
      template: "%s | پاراگ",
    },
    description: "آژانس دیجیتال مارکتینگ پاراگ",
    keywords,
    verification: buildVerification(settings),
    openGraph: { siteName: SITE_NAME, locale: LOCALE, type: "website", images: [DEFAULT_OG_IMAGE] },
    twitter: { card: "summary_large_image", images: [DEFAULT_OG_IMAGE] },
    ...(settings.indexing.noindex || settings.availability.mode === "coming-soon"
      ? {
          robots: {
            index: false,
            follow: false,
            googleBot: { index: false, follow: false },
          },
        }
      : {
          robots: { index: true, follow: true },
        }),
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();

  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#0caf20" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">
        <BootLoader>
          {/* Parag mark (same geometry as app/icon.svg), inline so it paints with the HTML. */}
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="49 37 1007 1007" focusable="false">
            <path
              fill="#0caf20"
              d="M773.19,46.62c-72.7,0-141.04,28.31-192.45,79.71-51.4,51.41-79.71,119.75-79.71,192.44h102c0-93.83,76.33-170.16,170.16-170.16s170.16,76.33,170.16,170.16-76.17,169.95-169.72,170.15l-170.61.1v-123.67h-102v123.73l-98.16.06-172.55-168.5-130.42-.22,178.17,173.99c-124.91,24.79-219.35,134.99-219.35,266.79,0,150.07,122.09,272.16,272.16,272.16,72.41,0,140.57-28.12,191.91-79.18,51.32-51.04,79.81-119,80.24-191.36v-171.8s170.75-.1,170.75-.1c72.58-.16,140.78-28.53,192.06-79.9,51.28-51.38,79.52-119.66,79.52-192.25,0-150.07-122.09-272.16-272.16-272.16ZM501.02,762.38c-.64,93.19-76.93,168.99-170.15,168.99s-170.16-76.33-170.16-170.16,76.54-170.02,170.66-170.02l169.65-.1v171.29Z"
            />
          </svg>
        </BootLoader>
        <ContactProvider contact={settings.contact}>
        {settings.availability.mode === "live" ? (
          <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }} />
            <CmsSiteIntegrations settings={settings} />
            <AppShell>{children}</AppShell>
          </>
        ) : (
          <SiteStatus mode={settings.availability.mode} message={settings.availability.message} contact={settings.contact} />
        )}
        </ContactProvider>
        <PageFlip />
      </body>
    </html>
  );
}
