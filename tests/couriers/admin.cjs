const assert = require("node:assert/strict");
const { start, state, here } = require("./browser.cjs");

(async () => {
  state.admin = true;
  state.user = "admin1";
  state.biz = "adminbiz";
  let session;
  try {
    session = await start();
    let p = session.page;
    const button = (name) => p.getByRole("button", { name, exact: true });
    const flag = (name) => p.getByRole("switch", { name, exact: true });
    await p.goto(here + "/admin");
    await button("Couriers").click();
    await p.getByRole("heading", { name: "Courier control", exact: true }).waitFor();
    assert.equal(await button("Save global policy").isDisabled(), true);
    await p.screenshot({ path: "../../../check/admin-controls.png", fullPage: true });
    // A draft must not affect merchants until an administrator confirms.
    await button("Selected merchants only Only shops with an explicit allow policy.").click();
    assert.equal(state.platform.all_merchants, true);
    await button("Save global policy").click();
    await button("Cancel").click();
    assert.equal(state.controlWrites.length, 0);
    await button("Save global policy").click();
    state.adminFail = true;
    await button("Apply policy").click();
    await p.getByText("Could not save global policy. Refresh and try again.").waitFor();
    assert.equal(state.platform.all_merchants, true);
    state.adminFail = false;
    await button("Save global policy").click();
    await button("Apply policy").click();
    await p.getByText("Global courier policy saved").waitFor();
    assert.equal(state.platform.all_merchants, false);
    // Only a selected tenant gets access. A suspended shop cannot be edited.
    assert.equal(await p.getByRole("button", { name: "Manage Paused Shop" }).isDisabled(), true);
    await p.getByLabel("Search merchants").fill("Cinnamon");
    assert.equal(await p.getByRole("button", { name: "Manage Pepper House" }).count(), 0);
    await p.getByRole("button", { name: "Manage Cinnamon Studio" }).click();
    await p.getByLabel("Allow access", { exact: true }).check();
    await flag("Koombiyo setup access").click();
    await button("Save merchant access").click();
    await p.getByText("Merchant courier access saved").waitFor();
    assert.equal(state.controls.biz1.access, "allow");
    assert.equal(state.controls.biz1.allow_setup, false);
    await p.getByLabel("Search merchants").fill("");
    await p.getByRole("button", { name: "Manage Pepper House" }).click();
    await p.getByLabel("Block access", { exact: true }).check();
    await button("Save merchant access").click();
    await p.getByRole("dialog").waitFor({ state: "hidden" });
    assert.equal(state.controls.biz2.access, "block");
    // Responsive editing stays usable and the full page does not overflow.
    await p.setViewportSize({ width: 390, height: 844 });
    await p.getByRole("button", { name: "Manage Cinnamon Studio" }).click();
    await p.getByRole("dialog").waitFor();
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await button("Cancel").click();
    await session.browser.close();

    state.admin = false;
    state.user = "user1";
    state.biz = "biz1";
    session = await start();
    p = session.page;
    await p.goto(here + "/settings/couriers");
    await button("Try Test Mode").waitFor();
    assert.equal(await button("Set up").count(), 0);
    await button("Try Test Mode").click();
    await button("Connect demo account").click();
    state.platform.koombiyo_test = false;
    await button("Exit test").waitFor({ state: "hidden", timeout: 22000 });
    assert.equal(await button("Try Test Mode").count(), 0);
    state.platform.koombiyo_test = true;
    await p.reload();
    await button("Try Test Mode").click();
    await button("Connect demo account").waitFor();
    // The master switch wins over explicit tenant allow; direct route is blocked.
    state.platform.enabled = false;
    await p.reload();
    await p.getByRole("heading", { name: "Courier integrations are unavailable" }).waitFor();
    await p.goto(here + "/settings");
    await p.getByRole("heading", { name: "Settings", exact: true }).waitFor();
    await p.waitForTimeout(600);
    assert.equal(await p.getByRole("link", { name: /Courier integrations/ }).count(), 0);
    state.pref = "Domex";
    await p.goto(here + "/orders/new");
    await p.locator("#order-courier").getByText("Domex").waitFor();
    state.platform.enabled = true;
    state.accessFails = true;
    await p.goto(here + "/settings/couriers");
    await p.getByRole("alert").waitFor();
    assert.equal(await button("Try Test Mode").count(), 0);
    state.accessFails = false;
    await button("Retry").click();
    await button("Try Test Mode").waitFor();
    await p.goto(here + "/admin");
    await p.waitForURL("**/dashboard");
    assert.equal(await button("Couriers").count(), 0);
    await session.browser.close();
    // Another merchant cannot see the feature even with global master on.
    state.user = "user2";
    state.biz = "biz2";
    session = await start();
    p = session.page;
    await p.goto(here + "/settings/couriers");
    await p.getByRole("heading", { name: "Courier integrations are unavailable" }).waitFor();
    assert.equal(await button("Try Test Mode").count(), 0);
    assert.deepEqual(state.errors, []);
    console.log(
      "PASS global confirmation, failed save, selected rollout, individual controls, open session revocation, manual fallback, route authorization and second merchant isolation",
    );
  } finally {
    await session?.browser.close().catch(() => {});
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
