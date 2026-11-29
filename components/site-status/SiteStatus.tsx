import type { CmsContact } from "@/lib/contact";

// Shown in place of the whole site while the panel's «وضعیت نمایش سایت» is not
// «نمایش عادی». proxy.ts sends it with 503 (maintenance) or noindex (coming soon).
// Deliberately short: logo, one line, one sentence, a way to reach us.

type Mode = "maintenance" | "coming-soon";

const COPY: Record<Mode, { title: string; text: string }> = {
  maintenance: {
    title: "به‌زودی برمی‌گردیم",
    text: "سایت در حال به‌روزرسانی است. کمی بعد دوباره سر بزنید.",
  },
  "coming-soon": {
    title: "به‌زودی",
    text: "سایت تازهٔ پاراگ در راه است.",
  },
};

export function SiteStatus({
  mode,
  message,
  contact,
}: {
  mode: Mode;
  message: string | null;
  contact?: CmsContact;
}) {
  const copy = COPY[mode];
  const phone = contact?.phone;
  const tel = (contact?.phoneIntl || phone || "").replace(/[^\d+]/g, "");
  const email = contact?.email;

  return (
    <main className="site-status" data-mode={mode} dir="rtl">
      <div className="site-status__backdrop" aria-hidden="true">
        <span className="site-status__blob site-status__blob--a" />
        <span className="site-status__blob site-status__blob--b" />
      </div>

      <div className="site-status__inner">
        <span className="site-status__logo">
          {/* Vector logo: raster optimization is unnecessary. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-big-light.svg" alt="پاراگ" width={179} height={48} className="theme-light-only" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-big-dark.svg" alt="پاراگ" width={179} height={48} className="theme-dark-only" />
        </span>

        <span className="site-status__mark" aria-hidden="true">
          {mode === "maintenance" ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0L14.06 8.5A2 2 0 0 0 15.5 9.94l6.14 1.58a.5.5 0 0 1 0 .96L15.5 14.06a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z" />
            </svg>
          )}
        </span>

        <h1 className="site-status__title">{copy.title}</h1>
        <p className="site-status__text">{message || copy.text}</p>

        {(tel || email) && (
          <div className="site-status__contact">
            {tel && phone && (
              <a href={`tel:${tel}`} className="site-status__chip">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <span dir="ltr">{phone}</span>
              </a>
            )}
            {email && (
              <a href={`mailto:${email}`} className="site-status__chip">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <span dir="ltr">{email}</span>
              </a>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
