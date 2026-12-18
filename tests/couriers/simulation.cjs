const assert = require("node:assert/strict");
const { start, state, here } = require("./browser.cjs");
(async () => {
  const { page, browser } = await start();
  try {
    await page.goto(here + "/settings/couriers");
    const click = (name) => page.getByRole("button", { name, exact: true }).click();
    await click("Try Test Mode");
    await click("Connect demo account");
    await page.getByLabel("Select all pending").check();
    await click("Simulate booking (4)");
    await page.getByText("3 booked · 1 need review").waitFor();
    assert.equal(await page.getByText(/^DEMO ·/).count(), 3);
    await page.getByLabel("TEST003 COD").fill("2500");
    await click("Simulate booking (1)");
    const bills = await page.getByText(/^DEMO ·/).allTextContents();
    assert.equal(new Set(bills).size, 4);
    async function verifyPDF(count, width, height) {
      const done = page.waitForEvent("download", { timeout: 15000 });
      await click("Download PDF");
      const file = await done;
      const { PDFDocument } = require("pdf-lib");
      const pdf = await PDFDocument.load(require("node:fs").readFileSync(await file.path()));
      assert.equal(pdf.getPageCount(), count);
      for (const sheet of pdf.getPages()) {
        assert.equal(Math.round((sheet.getWidth() * 25.4) / 72), width);
        assert.equal(Math.round((sheet.getHeight() * 25.4) / 72), height);
      }
      const printed = await PDFDocument.load(await page.pdf({ preferCSSPageSize: true }));
      assert.equal(printed.getPageCount(), count);
      assert.equal(Math.round((printed.getPage(0).getWidth() * 25.4) / 72), width);
    }
    await click("Bulk waybills (4)");
    await verifyPDF(4, 100, 150);
    await click("A4");
    await verifyPDF(1, 210, 297);
    await page.keyboard.press("Escape");
    const order = page.locator("article").filter({ hasText: "TEST003" });
    for (const name of [
      "In transit",
      "Out for delivery",
      "Delivery failed",
      "Retry delivery",
      "Delivered",
    ]) {
      await order.getByRole("button", { name, exact: true }).click();
    }
    assert.equal(await order.getByRole("button").count(), 1);
    const other = page.locator("article").filter({ hasText: "TEST002" });
    for (const name of ["In transit", "Out for delivery", "Delivery failed", "Returned"])
      await other.getByRole("button", { name, exact: true }).click();
    await click("Reset test");
    await click("Connect demo account");
    await page.setViewportSize({ width: 360, height: 800 });
    await page.getByRole("checkbox", { name: "TEST001", exact: true }).check();
    await click("Simulate booking (1)");
    assert.equal(await page.getByText(/^DEMO ·/).count(), 1);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await click("View waybill");
    await verifyPDF(1, 100, 150);
    await page.keyboard.press("Escape");
    await click("Exit test");
    await click("Try Test Mode");
    await page.getByRole("button", { name: "Connect demo account" }).waitFor();
    assert.deepEqual(state.seen, []);
    assert.deepEqual(state.errors, []);
    console.log(
      "PASS single, bulk, rejected COD, retry, distinct waybills, redelivery, return, reset and isolation",
    );
  } finally {
    await browser.close();
  }
})();
