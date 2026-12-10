import './vendor/integ-ui-0.8.7/static.js';
// One family shell (@integ-life/ui 0.8.0): [logo ▾ | wordmark] … [language] [appearance].
// The page's own header stays the no-JS fallback; with JS it is replaced by the shared bar. Its text links
// do not move into the bar: "Brand resources" / "Product directory" are in every page's footer, "Open the app"
// is the hero's "App" link and the first product card (integ.life has no accounts of its own, so no Sign in).
const header = document.querySelector('header.site-header, header.masthead');
if (header) {
  const bar = document.createElement('integ-family-bar');
  bar.setAttribute('product','home');
  bar.setAttribute('locale',document.documentElement.lang || 'en');
  // The wordmark goes to this page's home (/zh/ on Chinese pages, / in English): take it from the page's own wordmark.
  bar.setAttribute('home-href',header.querySelector('a.wordmark')?.getAttribute('href') || '/');
  // Language: this page's equivalents in every locale, from the header's plain hreflang links (selecting one navigates).
  const links = [...header.querySelectorAll('.language-menu a[hreflang]')];
  if (links.length > 1) {
    const current = links.find(link => link.getAttribute('aria-current') === 'page') || links[0];
    bar.language = {
      value: current.getAttribute('lang'),
      options: links.map(link => ({ value: link.getAttribute('lang'), label: link.textContent.trim(), href: link.getAttribute('href') })),
    };
    // Choosing a language ends site.js's one-time browser-language hint, as clicking a menu link did.
    bar.addEventListener('il-language', () => { try { localStorage.setItem('integ-life-language-hint','done'); } catch (error) { /* private mode */ } });
  }
  header.replaceWith(bar);
  new MutationObserver(()=>bar.setAttribute('locale',document.documentElement.lang || 'en')).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
