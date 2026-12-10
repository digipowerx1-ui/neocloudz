// Cookie notice + Meta Pixel + LinkedIn Insight Tag + Google Tag Manager + X pixel, for pages this
// site serves but does not render itself: the proxied /landing-page (added to its HTML by
// src/app/landing-page/[[...path]]/route.ts). Tags load only after "Accept".
// Same storage key/format as components/layout/CookieConsent.tsx and public/webinar.html, so the
// visitor's choice is shared with the rest of www.neocloudz.com: keep them in step.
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

  if (stored && stored.value === 'accepted') { loadTags(); return; }
  if (stored) return; // "Necessary only" was chosen: nothing loads, no banner

  function showBanner() {
    var style = document.createElement('style');
    style.textContent =
      '.nc-cc{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:760px;margin:0 auto;display:flex;align-items:center;gap:20px;padding:18px 20px;border-radius:14px;background:#010a05;border:1px solid rgba(209,243,161,.2);box-shadow:0 12px 40px rgba(0,0,0,.35);font-family:inherit;color:#f4efea;-webkit-font-smoothing:antialiased;text-align:left}' +
      '.nc-cc p{margin:0;flex:1;font-size:14px;line-height:1.55;color:#f4efea}' +
      '.nc-cc a{color:#d1f3a1;text-decoration:underline}' +
      '.nc-cc-actions{display:flex;gap:10px;flex-shrink:0}' +
      '.nc-cc button{font-family:inherit;font-size:14px;font-weight:600;line-height:1.2;padding:11px 18px;border-radius:10px;cursor:pointer;border:1px solid rgba(244,239,234,.25);background:transparent;color:#f4efea;white-space:nowrap}' +
      '.nc-cc button:hover{border-color:rgba(244,239,234,.5)}' +
      '.nc-cc .nc-cc-yes{background:#d1f3a1;border-color:#d1f3a1;color:#010a05}' +
      '.nc-cc .nc-cc-yes:hover{background:#e2f8c2;border-color:#e2f8c2}' +
      '@media (max-width:640px){.nc-cc{flex-direction:column;align-items:stretch}.nc-cc-actions button{flex:1}}';
    document.head.appendChild(style);

    var box = document.createElement('div');
    box.className = 'nc-cc';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-live', 'polite');
    box.setAttribute('aria-label', 'Cookie notice');
    box.innerHTML =
      '<p>We use strictly necessary storage to run this page. If you click Accept, we also load the Meta Pixel, LinkedIn Insight Tag, Google Tag Manager and the X (Twitter) pixel, which set analytics and advertising cookies to measure site usage and our ad campaigns. &ldquo;Necessary only&rdquo; keeps it off. Read our <a href="https://www.neocloudz.com/cookie-policy" target="_blank" rel="noopener noreferrer">Cookie Policy</a>.</p>' +
      '<div class="nc-cc-actions"><button type="button" data-v="rejected" aria-label="Accept necessary cookies only">Necessary only</button><button type="button" class="nc-cc-yes" data-v="accepted" aria-label="Accept all cookies">Accept</button></div>';
    document.body.appendChild(box);

    box.addEventListener('click', function (e) {
      var v = e.target.getAttribute('data-v');
      if (!v) return;
      try { localStorage.setItem(KEY, JSON.stringify({ value: v, ts: new Date().toISOString() })); } catch (err) {}
      box.remove();
      style.remove();
      if (v === 'accepted') loadTags();
    });
  }

  // Add the banner once the page (a React app) has loaded, so it doesn't disturb React's hydration.
  if (document.readyState === 'complete') setTimeout(showBanner, 0);
  else window.addEventListener('load', function () { setTimeout(showBanner, 0); });
})();
