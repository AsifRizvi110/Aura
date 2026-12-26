# Aura Global Industries

Use Node.js 24. Run `npm ci`, `npm run build`, then `node server.mjs`. Open http://localhost:3000. See START-HERE.txt for local enrollment and SEO-GUIDE.md for search configuration.

## Hosting

GitHub Pages serves only dist/client. Its build uses VITE_STATIC_PAGES=true. Forms use EmailJS on static hosting. Verify allowed domains and templates. The logo offers a link to the existing hosted admin site. Pages submissions do not reach the separate dashboard database.

For a full installation deploy the Node server behind HTTPS with persistent private storage. Set PUBLIC_ORIGIN and DATA_DIR. Set AURA_OWNERS to two comma-separated owner emails before startup and use the same environment for invite commands. Local defaults use reserved example addresses. Set WHATSAPP_TO to comma-separated international digits along with the Meta settings in START-HERE.txt. Never upload credentials or the local database.

## Checks

Run npm run lint, npm run test:seo, node scripts/test-inquiries.mjs and node --import tsx scripts/test-mail.mjs after building. The build generates page HTML, navigation metadata, robots.txt and the sitemap from scripts/seo.mjs. Publish dist/client only on static hosts.
