# Pond Desk sign-in contract

## Trusted expiry

`GET /api/v2/session` remains private, behind Access and the server's verified issuer, audience, RSA signature and member allowlist. It returns:

- `signedInUntil`: ISO UTC date from the verified Access JWT `exp`, or `null` in local development / when a test identity supplies no expiry. Never decode a browser-provided token to display a trusted date.
- `editorSessionUntil`: ISO UTC expiry of the newly issued Desk session.
- `serverTime`: ISO UTC server clock for calculating an accurate remaining duration.
- Existing `token`, `user`, deployment and public-site fields remain compatible.

The production Access and Desk session durations are both seven days. The effective next sign-in requirement is the earlier expiry. A page does not extend Access by polling. The next UI release can display the expiry and remind the member within the last day, using serverTime to account for client clock skew. A missing expiry must never be shown as an invented date. Store returned session metadata in memory, not in a public URL or analytics event.

## Recovering an edit

All editor requests identify themselves with `X-Requested-With: XMLHttpRequest`. A Cloudflare-Access 401/403 challenge or explicit expired Desk session is handled as a rejected operation. The form stays open. The person signs in in another tab, then Continue fetches a new Desk session and replaces the old token only for the same email. Nothing is resent automatically. Page saves still enforce their original revision: a concurrent edit must be reported, never silently overwritten. About's Publish action saves the current form again before starting publication.

If publication was accepted before the connection expired, the result remains unknown. Reconnecting must tell the person to check the site and its history before trying again; it cannot claim that no publication happened. Operation progress is private and bound to the original session.

The server now records privacy-safe refusals for session, About and media routes: route, method and status only. No message body, email, cookie, token, photo or form field is logged.

## Public entry, private application

The reserved public entry is `https://frogpondboys.com/desk` (also `/desk/`). In this release it redirects to `https://desk.frogpondboys.com/v2/`. The welcome UI is a separate upcoming change: replace only this exact route with a data-free page explaining email, one-time code and seven-day access. No Access bypass is added to the private domain. The link destination must stay fixed; do not accept a redirect target from query parameters.

`https://frogpondboys.com/desk-logo.webp` serves the existing green studio badge for the sign-in page. These exact routes accept GET/HEAD only on public A. All editor assets, APIs and nested paths remain unavailable on public A/B; the origin and Desk stay protected. The router is `hosting/desk-entry.mjs`.

Basic Access branding can use the studio name, existing badge, background and short instructions. Full HTML login templates are not part of the free plan or this release. Keep the existing identity providers, members, policies and 168-hour duration unchanged. No new account or subscription is required.
