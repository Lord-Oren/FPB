# Frog Pond Boys 0.26.0

Prepared November 26, 2026. Local review release; not published and no deployment approval presumed.

## What changes

- frogpondboys.com/desk and /desk/ show a welcome page with the studio badge, the email-code steps and a fixed Sign in link to the existing private Pond Desk.
- The welcome page has no form or script. Only its exact inline style, three named fonts and the badge are allowed. Query parameters cannot change the sign-in destination, and no editor API becomes public.
- Settings > Your sign-in shows when the current sign-in ends. During the final 24 hours, a reminder appears in the hosted editor; an expired sign-in gets a clear message. Missing dates never become guessed dates.
- The earlier of the verified Access expiry and the editor expiry is preserved. Server time corrects the countdown when the computer clock is wrong, without moving the actual date displayed. Continue refreshes this information along with the editing token.
- Public A and B content and layouts remain unchanged. Forms and email notifications stay disabled.

## Verification

327 tests passed with PostgreSQL 17 before changes. The final suite and delivery checks are recorded in the archive report. Independent review found and corrected a clock-skew display error before packaging: with a computer two hours behind, the displayed expiry used to be two hours early even though the countdown was correct.

The welcome page was checked at 360, 390, 768 and 1440 px, with and without simulated injected scripts under its real security policy. The scripts stayed blocked, and the badge, fonts, links and keyboard focus worked. The expiry UI was checked at 390 and 1440 px with four days remaining, the last day, an expired session, missing dates, and computer clocks two hours behind and five hours ahead, using America/New_York. Session responses were synthetic in the local test; no owner's account was used.

All 26 standalone A pages and 26 B pages are byte-identical to the 0.25.0 archive for the same seed content. All 52 were opened locally at phone size. Container checks use the server's 512 MiB and half-CPU limits. The existing live Access branding was viewed without signing in or changing any settings.

## Delivery and remaining checks

The complete archive contains the exact committed source, locked dependency declarations, 52 standalone HTML previews, an English review PDF and file hashes. No installed dependencies, private data, credentials or backup is included. The archive stays internal; the HTML and PDF can be shared with the studio.

A new written go and fresh encrypted backup restored and compared are required before deployment. After deployment, verify /desk through Cloudflare and Settings > Your sign-in with a real session. The original add-person report remains open until the affected member confirms the result; local recovery tests do not substitute for that confirmation.

There is no content-schema or data migration in this release. Reverting application code to 0.25.0 removes the welcome page and reminder but preserves its previous session recovery and public entry redirect. Do not restore an older database just to revert application code.
