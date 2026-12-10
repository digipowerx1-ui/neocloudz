// Conversion events for the marketing tags in components/layout/CookieConsent.tsx.
// Those tags (and window.fbq / window.dataLayer) exist only after the visitor clicked
// "Accept", so without consent every call here is a no-op and nothing is sent.

type TrackingWindow = Window & {
  fbq?: (...args: unknown[]) => void;
  dataLayer?: Record<string, unknown>[];
};

/** A contact or sales form was submitted successfully. */
export function trackLead(formType: string) {
  const w = window as TrackingWindow;
  // Meta standard "Lead" event
  w.fbq?.("track", "Lead", { content_category: formType });
  // For Google Tag Manager: tags (GA4, Google Ads, LinkedIn or X conversions) can trigger on this event
  w.dataLayer?.push({ event: "generate_lead", form_type: formType });
}
