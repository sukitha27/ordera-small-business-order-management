# Courier integrations review

Open **Settings → Courier integrations** in a sample shop, without an API key or an Ordera login. The review browser intercepts requests and keeps changes in memory. Closing the browser clears the sample shop. External links, including the Koombiyo portal, are blocked in this browser.

## Start the review

From the repository root, use Node 22 and run the following commands in a development checkout.

```sh
npm ci
cd tests/couriers
npm ci
npx playwright install chromium
npm run build
npm test
npm run review
```

The build command in this directory generates the normal app bundle with local test endpoints. Use this build only for review. The test dependencies are isolated from the app. On a computer with Chromium installed, you can set CHROMIUM_PATH to its executable instead of installing the Playwright browser.

## What to try

1. Pick a default courier. Open a new order and change the selection. Existing orders keep their assigned courier.
2. Open Koombiyo setup, select **Waiting for approval** and save. Reload and check the saved step. Choose **Not started** to clear progress.
3. Open **View orders** for Trans Express, change the courier filter, then choose **All couriers**. Check that selected orders clear when you switch couriers.
4. Switch the sidebar language and theme. On small screens, open the menu to find these controls.

The browser tests use sample orders. Only courier preferences and setup progress are saved in the simulation. Permission tests run the actual migration against a disposable PostgreSQL database with simulated authentication and publicly visible storefronts.

## Release boundary

The migration adds courier_preferences and courier_setups. A connected environment needs both tables to save settings. Review does not require applying the migration to a hosted project. Manual order entry still works if settings are unavailable.

The saved stage records what the merchant selected. It never grants API access. Credentials, automatic bookings, waybill allocation, status updates and payment changes are outside this phase.

## Platform administrator controls

The **Admin → Couriers** tab has a platform master switch, all or selected merchant rollout, and independent switches for Koombiyo setup and Test Mode. A business can inherit the default access policy, be allowed, or be blocked; its setup and test permissions can also be restricted. Global master and feature switches always take precedence. Suspended businesses and those with deletion scheduled cannot access the hub.

Apply `20261218225344_courier_platform_controls.sql` before deploying the new frontend. Its initial settings preserve existing integration and Test Mode access. Merchant pages check effective access through an invoker RPC, refresh on focus and every 15 seconds while visible, and hide access when a check fails. Database policies protect saved preference and setup writes directly; existing default preferences are still read during manual order entry. Client-only demo labels do not send shipments and do not constitute an API authorization check.

The browser suite exercises global policy confirmation, failed saves, the selected merchant rollout, merchant restrictions, direct navigation, open-session revocation and continued manual order entry. SQL tests exercise the actual migration with isolated accounts, including forbidden merchant writes and unrelated tenant access.

For an application rollback, restore the previous frontend revision. The migration is additive and can remain installed with its initial permissive platform settings. If controls have already been changed, review and restore the intended policy before reverting, because the database restrictions remain effective even on older clients. Do not delete existing merchant data.
