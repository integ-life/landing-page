// Production page counts only. Never send fragments or user content; of the query string only utm tags are kept.
(() => {
  if (location.hostname !== 'integ.life' || window.top !== window.self || window.integAnalyticsStarted) return;
  // Internal visits (the owner's own devices): a copy of internalVisit() in integ-gtm.js, kept here because that
  // file loads later (onload below). Same cookie string, same regex. ?internal=1 writes integ_internal=1 for all of
  // .integ.life, ?internal=0 removes it; while it is set nothing loads: no gtag, no gtag.js, no container.
  const internalVisit = () => {
    try {
      const flag = new URLSearchParams(location.search).get('internal');
      const cookie = (value, age) =>
        (document.cookie = `integ_internal=${value}; Domain=.integ.life; Path=/; Max-Age=${age}; SameSite=Lax; Secure`);
      if (flag === '0') cookie('', 0);
      else if (flag !== null) cookie('1', 63072000);
      return /(?:^|;\s*)integ_internal=1(?:;|$)/.test(document.cookie);
    } catch {
      return false;
    }
  };
  if (internalVisit()) return;
  window.integAnalyticsStarted = true;
  // Report the real path only for a known page, by rule: an optional two-letter language directory (/zh/, /de/ …),
  // then the home page or a known section, with or without index.html. A new language or a translated section
  // needs no change here; a new section is one more name in the list. Anything else, and the 404 page whatever
  // its address (<html data-page="not-found">), is reported as /not-found, so no typed-in text reaches GA.
  const knownPage = /^(?:\/[a-z]{2})?\/(?:(?:brand|investment|sites)\/)?(?:index\.html)?$/;
  const missing = document.documentElement?.dataset?.page === 'not-found';
  const path = !missing && knownPage.test(location.pathname) ? location.pathname : '/not-found';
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
  family.src = '/integ-gtm.js?v=3';
  family.onload = () => window.integGtm?.start({ ga_id: '', kind: 'portal', ...page });
  document.head.append(family);
})();
