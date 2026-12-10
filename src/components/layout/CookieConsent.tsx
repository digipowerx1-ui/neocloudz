"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";

// We deliberately persist the visitor's choice in localStorage rather than a
// cookie, so the stored choice itself sets no cookie. Marketing scripts (Meta Pixel,
// LinkedIn Insight Tag, Google Tag Manager, X pixel) load for every visitor on arrival
// (opt-out): only a stored "rejected" ("Necessary only") keeps them off.
// v2: re-asks everyone after the LinkedIn tag was added (v1 banner said "no tracking").
// v3: re-asks everyone after Google Tag Manager and the X pixel were added.
// v4: re-asks everyone after the Meta Pixel was put behind consent (v3 banner didn't name it).
// public/webinar.html and public/tracking/consent.js use the same key and format: keep them in step.
const CONSENT_KEY = "nc_cookie_consent_v4";

const META_PIXEL_ID = "1017638521387635";
const GTM_ID = "GTM-5M7F33W9";

type ConsentValue = "accepted" | "rejected";

// Minimal external store over localStorage so visibility stays in sync with the
// stored choice (including across tabs) without calling setState in an effect.
let listeners: Array<() => void> = [];

function subscribe(callback: () => void) {
  listeners.push(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CONSENT_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners = listeners.filter((l) => l !== callback);
    window.removeEventListener("storage", onStorage);
  };
}

// Whether the banner should be shown — true only when no choice is stored yet.
function getSnapshot(): boolean {
  try {
    return window.localStorage.getItem(CONSENT_KEY) === null;
  } catch {
    // localStorage unavailable (private mode / blocked) — still present the
    // disclosure rather than silently hiding it.
    return true;
  }
}

// True unless the visitor chose "Necessary only" — gates marketing scripts.
function getAccepted(): boolean {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    return raw === null || JSON.parse(raw).value !== "rejected";
  } catch {
    return true;
  }
}

// Never render the banner during SSR; this also prevents a hydration mismatch.
function getServerSnapshot(): boolean {
  return false;
}

function record(value: ConsentValue) {
  try {
    window.localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ value, ts: new Date().toISOString() })
    );
  } catch {
    /* no-op: choice simply won't persist if storage is blocked */
  }
  listeners.forEach((l) => l());
}

// On opt-out, delete the first-party cookies the tags set on this site (Meta _fbp/_fbc,
// Google _ga*/_gid/_gcl*). Cookies on the platforms' own domains can't be removed from here.
function clearTrackingCookies() {
  const host = window.location.hostname;
  const domains = ["", host, `.${host.replace(/^www\./, "")}`];
  for (const pair of document.cookie.split(";")) {
    const name = pair.split("=")[0].trim();
    if (!/^(_fbp|_fbc|_ga|_gid|_gcl)/.test(name)) continue;
    for (const d of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
    }
  }
}

type Twq = ((...args: unknown[]) => void) & {
  exe?: (...args: unknown[]) => void;
  queue?: unknown[];
  version?: string;
};

// X (Twitter) pixel base code plus the conversion event. The pixel ID (rlu4f)
// comes from the event ID tw-rlu4f-rluhn. The base code only runs once; the
// event fires again on every client-side page change.
function loadXPixel() {
  const w = window as unknown as { twq?: Twq };
  if (!w.twq) {
    // Same as X's base snippet: queue calls until uwt.js loads and takes over.
    const twq: Twq = (...args: unknown[]) => {
      if (typeof twq.exe === "function") twq.exe(...args);
      else twq.queue!.push(args);
    };
    twq.version = "1.1";
    twq.queue = [];
    w.twq = twq;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://static.ads-twitter.com/uwt.js";
    document.head.appendChild(script);
    twq("config", "rlu4f");
  }
  w.twq!("event", "tw-rlu4f-rluhn", {
    value: null,
    contents: [
      {
        content_type: null,
        content_id: null,
        content_name: null,
        content_price: null,
        num_items: null,
        content_group_id: null,
      },
    ],
    conversion_id: null,
    email_address: null,
    phone_number: null,
  });
}

export function CookieConsent() {
  const visible = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const accepted = useSyncExternalStore(
    subscribe,
    getAccepted,
    getServerSnapshot
  );

  const pathname = usePathname();
  const lastTracked = useRef<string | null>(null);

  // X conversion event: once per page, unless the visitor opted out.
  useEffect(() => {
    if (!accepted || lastTracked.current === pathname) return;
    lastTracked.current = pathname;
    loadXPixel();
  }, [accepted, pathname]);

  return (
    <>
      {/* Meta Pixel — loads unless the visitor opted out; no <noscript> pixel, as without JS we
          can't check the opt-out. Sends the first PageView here; fbevents.js itself sends
          one per client-side page change (history.pushState), so we don't add our own. */}
      {accepted && (
        <Script id="meta-pixel" strategy="afterInteractive">{`
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window,document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');
`}</Script>
      )}
      {/* LinkedIn Insight Tag — loads unless the visitor opted out. The <noscript> pixel
          is intentionally omitted: without JS we can't check the opt-out. */}
      {accepted && (
        <Script id="linkedin-insight" strategy="afterInteractive">{`
_linkedin_partner_id = "10463508";
window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
window._linkedin_data_partner_ids.push(_linkedin_partner_id);
(function(l) {
if (!l){window.lintrk = function(a,b){window.lintrk.q.push([a,b])};
window.lintrk.q=[]}
var s = document.getElementsByTagName("script")[0];
var b = document.createElement("script");
b.type = "text/javascript";b.async = true;
b.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
s.parentNode.insertBefore(b, s);})(window.lintrk);
`}</Script>
      )}
      {/* Google Tag Manager — loads unless the visitor opted out. Google's standard snippet: the
          'gtm.js' event it pushes is what fires the container's Page View triggers.
          Consent Mode is set to granted first, since this runs only when tracking is on. */}
      {accepted && (
        <Script id="gtm" strategy="afterInteractive">{`
window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function(){dataLayer.push(arguments);};
gtag('consent', 'default', {ad_storage:'granted', ad_user_data:'granted', ad_personalization:'granted', analytics_storage:'granted'});
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');
`}</Script>
      )}
      {visible && (
        <div
          className="cookie-consent"
          role="dialog"
          aria-live="polite"
          aria-label="Cookie notice"
        >
          <div className="cookie-consent-inner">
            <div className="cookie-consent-copy">
              <div className="cookie-consent-label">
                <span className="cookie-consent-dot" />
                COOKIE_NOTICE
              </div>
              <p>
                This site uses the Meta Pixel, LinkedIn Insight Tag, Google Tag
                Manager and the X (Twitter) pixel, which set analytics and
                advertising cookies to measure site usage and our ad campaigns.
                Choose &ldquo;Necessary only&rdquo; to turn them off. Read our{" "}
                <Link href="/cookie-policy" className="cookie-consent-link">
                  Cookie Policy
                </Link>{" "}
                to learn more.
              </p>
            </div>
            <div className="cookie-consent-actions">
              <button
                type="button"
                className="cookie-consent-btn cookie-consent-btn-ghost"
                aria-label="Accept necessary cookies only"
                onClick={() => {
                  record("rejected");
                  clearTrackingCookies();
                  // The tags already loaded on this page; reload so they stop right away
                  window.location.reload();
                }}
              >
                Necessary only
              </button>
              <button
                type="button"
                className="cookie-consent-btn cookie-consent-btn-solid"
                aria-label="Accept all cookies"
                onClick={() => record("accepted")}
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
