# Aura Global Industries

Use Node.js 24. Run `npm ci`, `npm run build`, then `node server.mjs`. Open http://localhost:3000. See START-HERE.txt for local enrollment and SEO-GUIDE.md for search configuration.

## Hosting

GitHub Pages serves only dist/client. Its build uses VITE_STATIC_PAGES=true. Contact and quote forms submit directly to Aura’s hosted inbox without cookies. EmailJS handles notifications and provides an email-only fallback if storage cannot be confirmed. A logo double-click opens the hosted sign-in dialog. Only the public inquiry endpoint accepts cross-origin requests from the two Aura storefront origins.

For a full installation deploy the Node server behind HTTPS with persistent private storage. Set PUBLIC_ORIGIN and DATA_DIR. Set AURA_OWNERS to two comma-separated owner emails before startup and use the same environment for invite commands. Local defaults use reserved example addresses. Set WHATSAPP_TO to comma-separated international digits along with the Meta settings in START-HERE.txt. Never upload credentials or the local database.

## Checks

Run npm run lint, npm run test:seo, node scripts/test-inquiries.mjs and node --import tsx scripts/test-mail.mjs after building. The build generates page HTML, navigation metadata, robots.txt and the sitemap from scripts/seo.mjs. Publish dist/client only on static hosts.

## Inquiry email

Contact and quote forms use Gmail service `service_aw36x0r` and the **Aura Website Inquiries** template `template_dyz19fg`. EmailJS stores the active template. Publishing the site does not change it.

To restore the template in EmailJS, set To Email to the fixed address `auraglobalindustries@gmail.com`, use the connected account as sender, leave CC and BCC empty and set Reply To to `{{customer_email}}`. Use the subject `Aura inquiry {{reference}} | {{category}} | {{quantity}}` and the [HTML recovery copy](email-templates/aura-inquiry.html). A blank reference means dashboard storage was unconfirmed.

Run `node --import tsx scripts/test-mail.mjs` for offline checks. For a live test, use EmailJS Test It with the Gmail service, company email and a test reference. Check Email History and the receiving inbox. A 200 response confirms acceptance only.

Customer quote acknowledgements are optional. Set the GitHub Actions variable `VITE_EMAILJS_QUOTE_REPLY_TEMPLATE` only after configuring a separate customer template, then rebuild. Leave it empty for owner alerts only. Never store secret tokens in VITE variables.

## Mobile inquiry alerts

The Pages storefront posts to the hosted Aura inbox. Notifications run on the inbox server after a new inquiry is saved. Log in on each trusted device and choose **Enable notifications**, allow the prompt, then choose **Send test alert**. On iPhone or iPad, add the dashboard to the Home Screen from Safari and open it there first. Alerts stay enabled after the dashboard locks. Choose **Turn off** before giving away a device.

For independent HTTPS deployments, generate a P-256 VAPID key pair, store the private JWK JSON as the persistent server secret `AURA_PUSH_JWK` and keep it out of client builds and Git. The server derives the public key. The existing hosted inbox already has its own key. Run `node scripts/test-inquiries.mjs` after building to test failure handling with simulated push services.
