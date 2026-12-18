const assert = require("node:assert/strict");
const { start, state, here } = require("./browser.cjs");
(async () => {
  const { page: p, browser } = await start();
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const txt = (t) => p.getByText(t, { exact: true });
  const select = async (selector, name) => {
    await selector.click();
    await p.getByRole("option", { name, exact: true }).click();
  };
  const view = (path) => p.goto(here + path);
  const hub = () => view("/settings/couriers");
  const def = p.getByRole("combobox", { name: "Default courier" }),
    courier = p.locator("#order-courier");
  try {
    await view("/settings");
    await txt("Courier integrations").click();
    await btn("Set up").click();
    assert.equal(new URL(p.url()).pathname, "/settings/couriers");
    assert.equal(await p.getByRole("dialog").locator("input:not([type=radio])").count(), 0);
    assert.equal(
      await p.getByRole("dialog").getByRole("link").getAttribute("href"),
      "https://client.koombiyodelivery.lk/",
    );
    await txt("Waiting for approval").click();
    await btn("Cancel").click();
    await btn("Set up").click();
    assert(await p.getByLabel("Not started", { exact: true }).isChecked());
    assert.equal(state.seen.length, 0);
    await txt("Waiting for approval").click();
    await btn("Save progress").click();
    await btn("Update").click();
    assert.equal(state.stage, "awaiting_approval");
    await txt("Account approved").click();
    state.postFails = true;
    await btn("Save progress").click();
    await p.getByRole("dialog").getByRole("alert").waitFor();
    assert.equal(state.stage, "awaiting_approval");
    state.postFails = false;
    await btn("Save progress").click();
    await btn("Update").waitFor();
    assert.equal(state.stage, "approved");
    await btn("Update").click();
    await txt("API key ready").click();
    await btn("Save progress").click();
    await btn("Update").waitFor();
    assert.equal(state.stage, "key_saved");
    await p.reload();
    await txt("API key ready").waitFor();
    await btn("Update").click();
    await txt("Not started").click();
    await btn("Save progress").click();
    await btn("Set up").waitFor();
    assert.equal(state.stage, "not_started");
    console.log(
      "PASS setup, cancel, portal, no secret inputs, failed save, retry, approval, key, reload, reset",
    );
    state.postFails = true;
    await select(def, "Trans Express");
    await p.locator("section[role],section [role=alert]").first().waitFor();
    assert.equal(state.pref, null);
    assert.equal(await def.innerText(), "Choose per order");
    state.postFails = false;
    await select(def, "Koombiyo");
    await txt("Default").waitFor();
    assert.equal(state.pref, "Koombiyo");
    await p.reload();
    await txt("Default").waitFor();
    assert.equal(await def.innerText(), "Koombiyo");
    await select(def, "Choose per order");
    await txt("Default").waitFor({ state: "hidden" });
    assert.equal(state.pref, null);
    console.log("PASS save failure and retry, default selected, reload and clear");
    await p.getByRole("link", { name: "Trans Express View orders" }).click();
    await txt("DUMMY002").first().waitFor();
    assert(!(await txt("DUMMY001").count()));
    assert.equal(new URL(p.url()).searchParams.get("courierFilter"), "Trans Express");
    await p.getByRole("checkbox").first().click();
    await txt("1 selected").waitFor();
    const filter = p.getByRole("combobox", { name: "Courier", exact: true });
    await select(filter, "Domex");
    await txt("DUMMY000").first().waitFor();
    assert(!(await txt("1 selected").count()));
    await select(filter, "Fardar");
    await txt("No matching orders for this courier.").waitFor();
    await p.getByRole("link", { name: "All couriers" }).click();
    await txt("DUMMY001").first().waitFor();
    await txt("DUMMY002").first().waitFor();
    console.log("PASS courier filtering, bulk selection cleared, empty state and return to all");
    state.pref = "Trans Express";
    await view("/orders/new");
    await courier.getByText("Trans Express").waitFor();
    await select(courier, "Pronto");
    assert.equal((await courier.innerText()).trim(), "Pronto");
    await view("/orders/order0");
    await courier.getByText("Domex").waitFor();
    console.log("PASS new order prefill and manual override, existing courier preserved");
    state.slow = 2000;
    await view("/orders/new");
    await select(courier, "DHL");
    await p.waitForTimeout(2200);
    assert.equal((await courier.innerText()).trim(), "DHL");
    state.slow = 0;
    state.getFails = true;
    await view("/orders/new");
    await select(courier, "Aramex");
    assert.equal((await courier.innerText()).trim(), "Aramex");
    await hub();
    await btn("Retry").first().waitFor();
    state.getFails = false;
    await btn("Retry").first().click();
    await def.waitFor();
    await btn("Retry").first().click();
    await btn("Set up").waitFor();
    console.log("PASS late response, unavailable settings, continued manual entry, load retry");
    for (const lang of ["en", "si"]) {
      await p.emulateMedia({ colorScheme: lang === "si" ? "dark" : "light" });
      state.lang = lang;
      state.stage = "key_saved";
      await hub();
      await p.getByRole("heading", { name: "Koombiyo", exact: true }).waitFor();
      for (const width of [320, 360, 375, 390, 600, 640, 720, 1024, 1280]) {
        await p.setViewportSize({ width, height: 800 });
        await p.waitForTimeout(50);
        const errors = await p.locator("main li").evaluateAll((rows) =>
          rows
            .map((r) => {
              const children = Array.from(r.children)
                .map((el) => el.getBoundingClientRect())
                .filter((b) => b.width && b.height);
              const overlap = children.some((a, i) =>
                children.some(
                  (b, j) =>
                    j < i &&
                    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1,
                ),
              );
              return { overflow: r.scrollWidth > r.clientWidth + 1, overlap };
            })
            .filter((x) => x.overflow || x.overlap),
        );
        assert.deepEqual(errors, [], lang + " layout at " + width);
        assert.equal(
          await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1),
          false,
        );
      }
    }
    console.log("PASS language and viewport checks");
    assert.deepEqual(state.errors, []);
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
