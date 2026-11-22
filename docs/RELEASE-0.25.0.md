# Frog Pond Boys 0.25.0

Prepared November 23, 2026. The owner authorized this lot after review, a new complete archive/PDF and a fresh encrypted backup restored and compared. The deployment receipt records the subsequent live result.

Pond Desk now recognizes expired sign-ins, retains typed content and offers reconnection in another tab. Continue renews the editing session in the original tab. The About publication handler passes sign-in failures to this recovery flow, including photo uploads. Previously, the About handler could swallow the reconnection prompt and the old tab could retain an expired token. A new row focuses its Name field instead of the hidden photo input. A changed identity cannot take over the existing form. Already-accepted publications retain an unknown result until checked; they are never resent automatically.

The server supplies verified Access expiry and the editor expiry for the upcoming expiry indicator. The new public /desk entry redirects to the protected editor for now; the full welcome page and expiry reminder belong to the next UI release. A public studio badge supports the standard Access branding. No editor API or private asset is exposed.

Version B's frog menus now appear immediately when Stop motion is active instead of freezing transparent at the first animation frame. Normal animation is preserved. All 27 current real-content A pages are byte-identical to the live version.

## Verification

- Before changes: 305 tests passed with PostgreSQL 17, none skipped.
- Final suite: 321 tests with PostgreSQL 17; complete build/export results are recorded in the archive verification report.
- Real-content local copy: added and published a fictional person without a photo; uploaded a photo after an expired session, then recovered from simultaneous Access/Desk expiration and published successfully. Verified About in A/B and the team on B's home page. No fictional person was added to production.
- 48 B menus: home/About, Standard/Cream, 360/390/768/1440 px, touch/keyboard, Stop motion, Tab/Escape and focus return. Normal animation also checked. No script errors.
- Signed expiry, forged/expired/service tokens, fixed public entry, private APIs, disabled forms, identity mismatch, uncertain publication results and About recovery have regression coverage.

The precise historical refusal after the owner's new code cannot be attributed: the old API did not log each business refusal and this token cannot read Access request logs. The reproduced recovery defects are fixed; owner confirmation on the live editor remains distinct from the local end-to-end test.

## Delivery and rollback

The package includes exact committed source, locked dependencies, 52 standalone seed-content HTML previews, an English PDF and SHA-256 manifest. Private data, backups, credentials and installed dependencies are excluded. Forms and email notifications stay disabled. Existing domains, paid server/database and costs remain unchanged.

The content schema is unchanged; a compatible 0.24.2 rollback is possible but restores the session and B menu defects. Keep the latest owner data when reverting code. Do not restore an old database solely to undo a code release. The welcome UI and expiry reminder are not presented as delivered in this version.
