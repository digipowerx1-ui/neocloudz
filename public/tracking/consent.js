// Meta Pixel + LinkedIn Insight Tag + Google Tag Manager + X pixel, for pages this site serves but
// does not render itself: the proxied /landing-page (added to its HTML by
// src/app/landing-page/[[...path]]/route.ts). No banner here: the tags load on arrival, unless the
// visitor chose "Necessary only" in the main site's banner (same storage key/format as
// components/layout/CookieConsent.tsx and public/webinar.html: keep them in step).
(function () {
  if (window.__ncConsent) return;
  window.__ncConsent = true;

  var KEY = 'nc_cookie_consent_v4', stored = null;
  try { stored = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}

  function loadMeta() {
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(window,document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    // Single page: stop Meta counting each #section link click as a new PageView
    fbq.disablePushState = true;
    fbq('init', '1017638521387635');
    fbq('track', 'PageView');
  }

  function loadLinkedIn() {
    window._linkedin_partner_id = "10463508";
    window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
    window._linkedin_data_partner_ids.push(window._linkedin_partner_id);
    (function(l) {
    if (!l){window.lintrk = function(a,b){window.lintrk.q.push([a,b])};
    window.lintrk.q=[]}
    var s = document.getElementsByTagName("script")[0];
    var b = document.createElement("script");
    b.type = "text/javascript";b.async = true;
    b.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
    s.parentNode.insertBefore(b, s);})(window.lintrk);
  }

  // Google's standard GTM snippet (its 'gtm.js' event fires Page View triggers);
  // Consent Mode granted, since this only runs after "Accept".
  function loadGTM() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
    window.gtag('consent', 'default', {ad_storage:'granted', ad_user_data:'granted', ad_personalization:'granted', analytics_storage:'granted'});
    (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','GTM-5M7F33W9');
  }

  function loadX() {
    !function(e,t,n,s,u,a){e.twq||(s=e.twq=function(){s.exe?s.exe.apply(s,arguments):s.queue.push(arguments);
    },s.version='1.1',s.queue=[],u=t.createElement(n),u.async=!0,u.src='https://static.ads-twitter.com/uwt.js',
    a=t.getElementsByTagName(n)[0],a.parentNode.insertBefore(u,a))}(window,document,'script');
    twq('config', 'rlu4f');
    twq('event', 'tw-rlu4f-rluhn', {
      value: null,
      contents: [
        {
          content_type: null,
          content_id: null,
          content_name: null,
          content_price: null,
          num_items: null,
          content_group_id: null
        }
      ],
      conversion_id: null,
      email_address: null,
      phone_number: null
    });
  }

  function loadTags() { loadMeta(); loadLinkedIn(); loadGTM(); loadX(); }

  // Opt-out: everything loads unless the visitor chose "Necessary only" on the main site
  if (!(stored && stored.value === 'rejected')) loadTags();
})();
