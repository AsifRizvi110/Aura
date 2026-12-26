# Aura Global Industries | International search setup

## Live site

The current public site is https://auraglobalindustries.com/
Its sitemap is https://auraglobalindustries.com/sitemap.xml

The 26 English URLs include 10 main pages and 16 guides. English is the initial indexed language. German, Spanish, Arabic and Urdu are user-selected interface translations on the same URLs. There are no separate language URLs or invented local offices.

## Buyer pages

| Buyer intent | Path | What to measure |
|---|---|---|
| Custom embroidered caps for US brands | /blog/custom-caps-usa/ | Event order and sample inquiries |
| Private label caps and leather for Canada | /blog/private-label-canada/ | Retail order inquiries |
| Wholesale leather goods for European buyers | /blog/wholesale-leather-europe/ | Jacket and accessory sample requests |
| Bulk custom cap manufacturer | /products/ | Cap quotes from 500 units |
| Private label leather goods manufacturer | /leather/ | Leather quotes from 100 units |

## Apne domain par lagana

1. Pehle domain aur hosting verify karein. Purana .com domain alag site chala raha tha. Uski backup aur URL list lena zaroori hai.
2. PowerShell mein apne final HTTPS address ke saath ye commands chalayein. Neeche diya domain sirf example hai.

~~~powershell
$env:SITE_ORIGIN = "https://www.example.com"
npm ci
npm run build
npm run test:seo
~~~

3. Rebuild ke baad usi domain par deploy karein. Independent Node server ke liye PUBLIC_ORIGIN bhi isi address par set karein. Domain change par purane URLs ko relevant pages par 301 redirect karein. Old domain aur preview ko alag se manage karna hoga.
4. Google Search Console mein final website ki URL-prefix property verify karein. Sitemaps mein sitemap.xml submit karein. URL Inspection mein home page, products, leather aur teen market guides check karein.
5. Performance mein United States, Canada aur European countries ko country filter se alag dekh kar queries, impressions, clicks aur inquiries compare karein. A specific position or indexing date cannot be promised.

## Editing and checks

- scripts/seo.mjs builds the titles, descriptions, static HTML, social cards, JSON-LD, canonical URLs, robots.txt and sitemap. It runs before npm run build. Edit the source data and generator. Direct edits to generated HTML will be overwritten.
- src/data/markets.ts contains the three market guides. src/i18n includes translated strings. Update both when changing the text.
- Add new routes to the React application and Vite entry list as needed. Run npm run test:seo after rebuilding. Review any missing assets and broken links before release.
- Static files alone do not include the private inbox. Keep the Worker or use the included Node server. Existing integrations need their own delivery credentials.
- Search Console verification and off-site links are external to this code.

Google Search Console https://search.google.com/search-console/
Google Search documentation https://developers.google.com/search/docs/fundamentals/seo-starter-guide
