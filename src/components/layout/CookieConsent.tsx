"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";

// We deliberately persist the visitor's choice in localStorage rather than a
// cookie, so declining keeps the site cookie-free. Marketing scripts (LinkedIn
// Insight Tag, Google Tag Manager, X pixel) load only when this key says "accepted".
// v2: re-asks everyone after the LinkedIn tag was added (v1 banner said "no tracking").
// v3: re-asks everyone after Google Tag Manager and the X pixel were added.
const CONSENT_KEY = "nc_cookie_consent_v3";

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

// True only after the visitor clicked "Accept" — gates marketing scripts.
function getAccepted(): boolean {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    return raw !== null && JSON.parse(raw).value === "accepted";
  } catch {
    return false;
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

  // X conversion event: once per page, only after consent.
  useEffect(() => {
    if (!accepted || lastTracked.current === pathname) return;
    lastTracked.current = pathname;
    loadXPixel();
  }, [accepted, pathname]);

  return (
    <>
      {/* LinkedIn Insight Tag — only loads after consent. The <noscript> pixel
          is intentionally omitted: without JS we can't check consent. */}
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
      {/* Google Tag Manager — only loads after consent. */}
      {accepted && (
        <>
          <Script
            id="gtm-loader"
            src="https://www.googletagmanager.com/gtm.js?id=GTM-5M7F33W9"
            strategy="afterInteractive"
          />
          <Script id="gtm-init" strategy="afterInteractive">{`
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
`}</Script>
        </>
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
                We use strictly necessary storage to run this site. If you click
                Accept, we also load the LinkedIn Insight Tag, Google Tag
                Manager and the X (Twitter) pixel, which set analytics and
                advertising cookies to measure site usage and our ad campaigns.
                &ldquo;Necessary only&rdquo; keeps it off. Read our{" "}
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
                onClick={() => record("rejected")}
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
