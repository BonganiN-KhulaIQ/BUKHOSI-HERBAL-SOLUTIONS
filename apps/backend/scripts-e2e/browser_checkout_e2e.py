"""Browser end-to-end: shopper checkout up to PayFast, simulated verified notification, return to confirmation.
Needs storefront on :8000, backend on :9000 with PAYFAST_SANDBOX_VALIDATE_URL=http://localhost:9911/validate.
PayFast itself is not contacted (we stop at the form and send the signed notification ourselves)."""
import hashlib, re, sys, threading, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from playwright.sync_api import sync_playwright

class H(BaseHTTPRequestHandler):
    def do_POST(self):
        self.rfile.read(int(self.headers.get("content-length", 0))); self.send_response(200); self.end_headers(); self.wfile.write(b"VALID")
    def log_message(self, *a): pass
srv = HTTPServer(("localhost", 9911), H); threading.Thread(target=srv.serve_forever, daemon=True).start()

results = []
def check(name, ok, extra=""):
    results.append(ok); print(("PASS " if ok else "FAIL ") + name, extra)

enc = lambda s: urllib.parse.quote_plus(s, safe="").replace("~", "%7E")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page()
    pg.goto("http://localhost:8000/za/products/hibiscus-tea")
    pg.get_by_test_id("add-product-button").click()
    pg.wait_for_timeout(3000)
    pg.goto("http://localhost:8000/za/checkout?step=address")
    pg.get_by_test_id("shipping-first-name-input").fill("Test")
    pg.get_by_test_id("shipping-last-name-input").fill("Buyer")
    pg.get_by_test_id("shipping-address-input").fill("1 Test Street")
    pg.get_by_test_id("shipping-postal-code-input").fill("1203")
    pg.get_by_test_id("shipping-city-input").fill(" matsulu ")
    pg.get_by_test_id("shipping-email-input").fill("test@example.com")
    pg.get_by_test_id("shipping-phone-input").fill("0820000000")
    pg.get_by_test_id("submit-address-button").click()
    pg.wait_for_selector("[data-testid=delivery-options-container]", timeout=20000)
    opts = pg.get_by_test_id("delivery-option-radio")
    names = [o.inner_text().replace("\n", " ") for o in opts.all()]
    check("collection and R15 local delivery offered (messy city text)", len(names) == 2 and any("Collection" in n for n in names) and any("Local delivery" in n and "15.00" in n for n in names), str(names))
    opts.filter(has_text="Local delivery").first.click()
    pg.get_by_test_id("submit-delivery-option-button").click()
    pg.wait_for_selector("text=PayFast", timeout=20000)
    check("PayFast offered as payment method", True)
    pg.get_by_text("PayFast (card or Instant EFT)").first.click()
    pg.get_by_test_id("submit-payment-button").click()
    pg.wait_for_selector("form[action*='payfast.co.za']", timeout=20000)
    form = pg.locator("form[action*='payfast.co.za']").first
    action = form.get_attribute("action")
    fields = {i.get_attribute("name"): i.get_attribute("value") for i in form.locator("input[type=hidden]").all()}
    check("form posts to PayFast sandbox", action == "https://sandbox.payfast.co.za/eng/process", action)
    check("form carries signature and amount", bool(fields.get("signature")) and fields.get("amount") == "115.00", str(fields.get("amount")))
    check("no passphrase in browser", "passphrase" not in fields)
    check("notify url points at backend", fields.get("notify_url", "").endswith("/hooks/payfast"))
    check("order not created by reaching the payment step", "confirmed" not in pg.url)

    pairs = [("m_payment_id", fields["m_payment_id"]), ("pf_payment_id", "1089251"), ("payment_status", "COMPLETE"),
             ("item_name", "BUKHOSI order"), ("amount_gross", fields["amount"]), ("amount_fee", "-3.00"), ("amount_net", "97.00"),
             ("merchant_id", fields["merchant_id"])]
    s = "&".join(f"{k}={enc(v)}" for k, v in pairs)
    body = s + "&signature=" + hashlib.md5(s.encode()).hexdigest()
    req = urllib.request.Request("http://localhost:9000/hooks/payfast", data=body.encode(), method="POST",
                                 headers={"content-type": "application/x-www-form-urlencoded"})
    check("verified notification accepted", urllib.request.urlopen(req).status == 200)

    pg.goto("http://localhost:8000/za/payfast/return", wait_until="networkidle")
    pg.wait_for_timeout(2000)
    check("return lands on order confirmation", "/order/" in pg.url and pg.url.endswith("/confirmed"), pg.url)
    txt = pg.inner_text("body")
    check("confirmation page shows the order", re.search(r"(?i)order", txt) is not None and "R" in txt)
    pg.screenshot(path="/home/claude/tools/confirmed.png", full_page=True)
    b.close()
print(f"\n{sum(results)}/{len(results)} checks passed"); sys.exit(0 if all(results) else 1)
