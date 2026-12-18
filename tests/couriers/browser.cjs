const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const root = path.resolve(__dirname, "../../dist/client");
const here = "http://127.0.0.1:4477";
const api = "http://127.0.0.1:3339";
const now = Date.now();
const state = {
  lang: "en",
  admin: false,
  accessFails: false,
  adminFail: false,
  platform: {
    id: true,
    enabled: true,
    all_merchants: true,
    koombiyo_setup: true,
    koombiyo_test: true,
    updated_at: new Date(now).toISOString(),
  },
  controls: {},
  controlWrites: [],
  pref: null,
  stage: null,
  getFails: false,
  postFails: false,
  slow: 0,
  seen: [],
  errors: [],
  user: "user1",
  biz: "biz1",
};
const orders = ["Domex", "Koombiyo", "Trans Express"].map((courier, i) => ({
  courier,
  id: "order" + i,
  business_id: "biz1",
  order_number: "DUMMY00" + i,
  customer_name: "Test " + i,
  customer_phone: "0700000000",
  payment_method: "cod",
  payment_status: "unpaid",
  subtotal: 2400,
  total: 2700,
  shipping_fee: 300,
  is_inquiry: false,
  created_at: new Date(now).toISOString(),
  status: "packed",
  waybill_number: "W" + i,
}));
function session(user) {
  return {
    access_token: "demo.user.token",
    refresh_token: "test",
    expires_at: Math.floor(now / 1000) + 7200,
    token_type: "bearer",
    user: {
      id: user,
      role: "authenticated",
      email: "test@example.invalid",
      app_metadata: {},
      user_metadata: {},
    },
  };
}
async function mock(route) {
  const req = route.request(),
    url = new URL(req.url()),
    method = req.method();
  if (url.origin === here) {
    let file = path.resolve(root, "." + url.pathname);
    if (!file.startsWith(root + "/") || !fs.existsSync(file) || fs.statSync(file).isDirectory())
      file = path.join(root, "index.html");
    return route.fulfill({ path: file });
  }
  if (url.origin !== api) {
    if (url.host.endsWith("koombiyodelivery.lk") || ["xhr", "fetch"].includes(req.resourceType()))
      state.errors.push("Unexpected external request");
    return route.abort();
  }
  const headers = {
    "Access-Control-Allow-Origin": here,
    "Access-Control-Allow-Headers": req.headers()["access-control-request-headers"] || "*",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS, HEAD",
    "Access-Control-Expose-Headers": "Content-Range",
    "content-range": "*/0",
  };
  const send = (json, status = 200) => route.fulfill({ status, headers, json });
  if (method === "OPTIONS" || method === "HEAD") return route.fulfill({ status: 200, headers });
  const table = url.pathname.split("/").at(-1),
    single = req.headers()["accept"]?.includes("vnd.pgrst.object");
  const obj = (body) => send(single || method === "POST" ? body : body ? [body] : []);
  const body = req.postDataJSON();
  const business_id = state.biz;
  const bad = () => send({ message: "test error", code: "42501" }, 403);
  if (
    !["GET", "HEAD"].includes(method) &&
    ![
      "courier_setups",
      "courier_preferences",
      "businesses",
      "can_create_order",
      "courier_access_for",
      "courier_platform_controls",
      "courier_merchant_controls",
    ].includes(table)
  ) {
    state.errors.push("Unexpected write to " + table);
    return bad();
  }
  if (table === "businesses") {
    if (method === "PATCH") state.lang = body.language;
    return obj({
      id: business_id,
      user_id: state.user,
      business_name: "Cinnamon Studio",
      owner_name: "Test Merchant",
      language: state.lang,
      plan: "starter",
      logo_url: null,
    });
  }
  if (table === "user_roles")
    return state.admin ? obj({ user_id: state.user, role: "admin" }) : send([]);
  if (table === "courier_access_for") {
    assert.equal(body.p_business_id, state.biz);
    if (state.accessFails) return bad();
    const c = state.controls[body.p_business_id];
    const hub =
      state.platform.enabled &&
      (c?.access === "allow" ||
        ((c?.access ?? "inherit") === "inherit" && state.platform.all_merchants));
    return send([
      {
        hub_enabled: hub,
        setup_enabled: hub && state.platform.koombiyo_setup && (c?.allow_setup ?? true),
        test_enabled: hub && state.platform.koombiyo_test && (c?.allow_test ?? true),
      },
    ]);
  }
  if (table === "admin_business_usage") {
    if (!state.admin) return bad();
    return send(
      [
        ["biz1", "user1", "Cinnamon Studio"],
        ["biz2", "user2", "Pepper House"],
        ["biz3", "user3", "Paused Shop"],
      ].map(([id, user_id, business_name]) => ({
        id,
        user_id,
        business_name,
        owner_name: "Test Merchant",
        plan: "starter",
        orders_total: 0,
        revenue_total: 0,
        orders_this_month: 0,
        is_suspended: id === "biz3",
        deletion_scheduled_at: null,
        created_at: new Date(now).toISOString(),
      })),
    );
  }
  if (table === "courier_platform_controls") {
    if (method === "PATCH") {
      if (!state.admin || state.adminFail) return bad();
      assert.equal(url.searchParams.get("updated_at"), "eq." + state.platform.updated_at);
      state.platform = {
        ...state.platform,
        ...body,
        updated_at: new Date(Date.now()).toISOString(),
      };
      state.controlWrites.push(body);
      return obj({ id: true });
    }
    return obj(state.platform);
  }
  if (table === "courier_merchant_controls") {
    if (method !== "GET") {
      if (!state.admin || state.adminFail) return bad();
      const id =
        method === "POST" ? body.business_id : url.searchParams.get("business_id").slice(3);
      if (method === "PATCH")
        assert.equal(url.searchParams.get("updated_at"), "eq." + state.controls[id].updated_at);
      state.controls[id] = {
        ...state.controls[id],
        ...body,
        business_id: id,
        updated_at: new Date(Date.now()).toISOString(),
      };
      state.controlWrites.push(body);
      return obj({ business_id: id });
    }
    return send(Object.values(state.controls));
  }
  if (table === "merchant_connect_settings") return obj({ enabled: true });
  if (table === "user") return send(session(state.user).user);
  if (table === "can_create_order")
    return send({ allowed: true, plan: "starter", used: 2, limit: 100 });
  if (["courier_setups", "courier_preferences"].includes(table)) {
    const setup = table === "courier_setups";
    if (method === "POST") {
      if (state.postFails) return bad();
      assert.equal(body.business_id, state.biz);
      assert.deepEqual(
        Object.keys(body).sort(),
        setup ? ["business_id", "provider", "stage"] : ["business_id", "default_courier"],
      );
      if (setup) {
        assert.equal(body.provider, "koombiyo");
        state.stage = body.stage;
      } else state.pref = body.default_courier;
      state.seen.push(body);
      return obj(body);
    }
    assert.equal(url.searchParams.get("business_id"), "eq." + state.biz);
    if (state.getFails) return bad();
    if (!setup && state.slow) await new Promise((r) => setTimeout(r, state.slow));
    if (setup) assert.equal(url.searchParams.get("provider"), "eq.koombiyo");
    return obj(
      setup
        ? state.stage
          ? { stage: state.stage }
          : null
        : state.pref
          ? { default_courier: state.pref }
          : null,
    );
  }
  if (table === "orders") {
    if (url.searchParams.get("id"))
      return obj(orders.find((o) => "eq." + o.id === url.searchParams.get("id")));
    return send(
      orders.filter(
        (o) =>
          !url.searchParams.has("courier") || url.searchParams.get("courier") === "eq." + o.courier,
      ),
    );
  }
  if (table === "order_tracking_links") return obj(null);
  return send([]);
}
async function start(review = false) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    headless: !review,
  });
  const page = await browser.newPage({
    viewport: { width: 1366, height: 945 },
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(5500);
  page.on("pageerror", (err) => {
    state.errors.push(err.message);
    console.log("ERROR", err.message);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error" && !msg.text().includes("Failed to load resource"))
      console.log(msg.text().slice(0, 190));
  });
  await page.context().route("**/*", mock);
  await page.context().routeWebSocket("**/*", () => {});
  await page.addInitScript(
    (s) => localStorage.setItem("sb-127-auth-token", JSON.stringify(s)),
    session(state.user),
  );
  return { browser, page };
}
module.exports = { start, here, state };

if (require.main === module) {
  (async () => {
    const { page, browser } = await start(true);
    page.once("close", () => browser.close());
    console.log("Local sample shop. Close the Chromium window to finish.");
    await page.goto(here + "/settings/couriers");
  })();
}
