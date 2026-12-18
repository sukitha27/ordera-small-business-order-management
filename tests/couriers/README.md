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
