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

## Shared invoice dashboard

Both signed-in owners use /admin/invoices/ on the Node server. Create an invoice from an inquiry or open Records to update it. Mark paid fills the balance and applies the small seal alongside the status when a seal is configured. Save or update to queue the PDF. Manual payment entry alone does not add the seal.

Run npm ci and npm run build with Node 24. Use node server.mjs for the dashboard. See START-HERE.txt for partner enrollment. GitHub Pages serves the storefront only. Run node scripts/test-billing.mjs and node scripts/test-inquiries.mjs after a build.

### Private files

The public checkout works with a generic banner, no stamp and no Google connection. Copy worker/invoice.example.json to worker/private/invoice.json. Supply the four footer lines, Google spreadsheet ID (book), numeric tab ID (gid), Drive folder ID (folder) and the public HTTPS server origin without a trailing slash. Place the company stamp in worker/private/seal.webp using the supplied 899 by 1599 photo layout. The ink extraction is calibrated to that image. Optionally add worker/private/cover.webp as a 1942 by 809 banner. Rebuild after changes. Keep worker/private, dist/server and data out of public hosting and source control.

### Connecting a new deployment

Use a dedicated spreadsheet with a blank tab named Caps & Leather and a dedicated Drive folder. Use a trusted owner-only Apps Script project. In the dashboard open Google Sheets, generate the private setup script and paste it in the project. Run setupAura once within 20 minutes as the Google owner. Review the requested access to Sheets, Drive, the dashboard and background execution. The script initializes the blank sheet, stores its key in Google user properties and polls every minute. The dashboard endpoint must be reachable over HTTPS. For PDF revisions ensure Google Drive API access is enabled in the script project. Check the execution logs and dashboard after a test invoice.

Do not pair a second instance to the live register or rerun setup on an already connected production site. This repository contains the setup template and no live pairing secrets, customer records or exported invoices.
