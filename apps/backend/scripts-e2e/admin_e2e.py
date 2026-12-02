"""Admin e2e: login, sales overview page, product compliance widget, restricted-publish guard, unauthenticated access.
Env: ADMIN_EMAIL, ADMIN_PW. Backend on :9000 (admin at /app)."""
import json, os, sys, urllib.request
from playwright.sync_api import sync_playwright
A = "http://localhost:9000"; res = []
def check(n, ok, x=""): res.append(ok); print(("PASS " if ok else "FAIL ") + n, x)
def call(path, method="GET", body=None, token=None):
    req = urllib.request.Request(A + path, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={"content-type": "application/json", **({"authorization": f"Bearer {token}"} if token else {})})
    try:
        r = urllib.request.urlopen(req); return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"{}")

st, _ = call("/admin/sales-summary"); check("sales summary refuses unauthenticated requests", st == 401, st)
st, t = call("/auth/user/emailpass", "POST", {"email": os.environ["ADMIN_EMAIL"], "password": os.environ["ADMIN_PW"]}); tok = t["token"]
st, s = call("/admin/sales-summary?from=2026-01-01&to=2026-12-31", token=tok)
check("sales summary returns totals", st == 200 and s["summary"]["orders"] >= 1 and s["summary"]["revenue"] > 0, s.get("summary", {}).get("orders"))
st, _ = call("/admin/sales-summary?from=2026-12-31&to=2026-01-01", token=tok); check("reversed range rejected", st == 400, st)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1400, "height": 900})
    pg.goto(A + "/app/login", wait_until="load"); pg.wait_for_timeout(6000)
    pg.locator("input[name=email]").fill(os.environ["ADMIN_EMAIL"]); pg.locator("input[name=password]").fill(os.environ["ADMIN_PW"])
    pg.get_by_role("button", name="Continue with Email").click(); pg.wait_for_timeout(4000)
    check("admin login works", "/login" not in pg.url, pg.url)
    pg.goto(A + "/app/sales", wait_until="load"); pg.wait_for_timeout(4000)
    check("Sales overview page shows KPIs", pg.get_by_test_id("kpi-orders").count() == 1 and "R" in pg.get_by_test_id("kpi-revenue").inner_text(), pg.get_by_test_id("kpi-revenue").inner_text() if pg.get_by_test_id("kpi-revenue").count() else "missing")
    check("sidebar has Sales overview link", pg.get_by_role("link", name="Sales overview").count() >= 1)
    pg.screenshot(path="/home/claude/tools/admin-sales.png")
    st, pr = call("/admin/products?handle=hibiscus-tea&fields=id,metadata", token=tok); pid = pr["products"][0]["id"]
    pg.goto(f"{A}/app/products/{pid}", wait_until="load"); pg.wait_for_timeout(4000)
    check("product page shows Selling status widget", pg.get_by_test_id("compliance-widget").count() == 1)
    pg.get_by_test_id("compliance-select").click(); pg.get_by_role("option", name="Restricted (cannot be sold)").click(); pg.wait_for_timeout(2500)
    st, pr = call(f"/admin/products/{pid}?fields=metadata,status", token=tok)
    check("widget saves restricted and unpublishes", pr["product"]["metadata"]["compliance_status"] == "restricted" and pr["product"]["status"] == "draft", (pr["product"]["metadata"].get("compliance_status"), pr["product"]["status"]))
    pg.screenshot(path="/home/claude/tools/admin-product.png")
    b.close()

st, r = call(f"/admin/products/{pid}", "POST", {"status": "draft"}, tok); st, r = call(f"/admin/products/{pid}", "POST", {"status": "published"}, tok)
check("restricted product cannot be published", st >= 400, f"{st} {r.get('message','')[:80]}")
st, pr = call(f"/admin/products/{pid}?fields=status", token=tok); check("failed publish left it as draft", pr["product"]["status"] == "draft", pr["product"]["status"])
call(f"/admin/products/{pid}", "POST", {"metadata": {"compliance_status": "pending_review"}}, tok)
st, r = call(f"/admin/products/{pid}", "POST", {"status": "published"}, tok); check("after clearing, it can be published again", st == 200, st)
print(f"\n{sum(res)}/{len(res)} checks passed"); sys.exit(0 if all(res) else 1)
