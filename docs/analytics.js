// Production page counts only. Never send fragments or user content; of the query string only utm tags are kept.
(() => {
  if (location.hostname !== 'integ.life' || window.top !== window.self || window.integAnalyticsStarted) return;
  window.integAnalyticsStarted = true;
  const publicPaths = new Set(['/', '/brand/', '/brand/index.html', '/index.html', '/investment/', '/investment/index.html']);
  const path = publicPaths.has(location.pathname) ? location.pathname : '/not-found';
  // Traffic source: utm tags in a fixed order, other query parameters dropped.
  const search = new URLSearchParams(location.search);
  const utm = new URLSearchParams();
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) {
    if (search.get(key)) utm.set(key, search.get(key));
  }
  const query = utm.toString() ? `?${utm}` : '';
  // The external site this visit came from, origin only; same host or unreadable is ''.
  let referrer = '';
  try {
    const from = document.referrer ? new URL(document.referrer) : null;
    if (from && from.hostname !== location.hostname) referrer = `${from.origin}/`;
  } catch {
    referrer = '';
  }
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  const page = { page_location: `https://integ.life${path}${query}`, page_title: 'Integ Life Portal', page_referrer: referrer };
  gtag('config', 'G-S3SWEL5RC8', {
    send_page_view: false,
    ...page,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  gtag('event', 'page_view', { ...page, send_to: 'G-S3SWEL5RC8' });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=G-S3SWEL5RC8';
  document.head.append(script);
  // The family GTM container and the universal events (integ-gtm.js). It never sends page_view; it gets the same
  // sanitized page fields as the page_view above. ga_id '' = this site's own ID is the rollup, send once.
  const family = document.createElement('script');
  family.async = true;
  family.src = '/integ-gtm.js?v=2';
  family.onload = () => window.integGtm?.start({ ga_id: '', kind: 'portal', ...page });
  document.head.append(family);
})();
