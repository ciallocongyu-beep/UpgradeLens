"""Optional browser smoke test. Set EDGE_PATH or use the installed Playwright browser."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("EDGE_PATH"), headless=True)
    url = os.getenv("UPGRADE_URL") or (Path(__file__).resolve().parents[1]/"dist/site/index.html").as_uri()
    for width, height in ((1440,1000), (390,844)):
        page=browser.new_page(viewport={"width": width,"height": height}, locale="en-US")
        page.set_default_timeout(3000)
        errors, requests = [], []
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("request", lambda r: requests.append(r.url))
        page.goto(url)
        expect(page.locator("#route")).to_contain_text("1.132.3")
        def capture(name):
            if os.getenv("SCREENSHOTS"):
                page.screenshot(path=str(Path(os.environ["SCREENSHOTS"])/f"{name}-{width}.png"), full_page=True)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        capture("default")
        with page.expect_download() as archive:
            page.locator("#get-source").click()
        import zipfile
        with zipfile.ZipFile(archive.value.path()) as z:
            assert "UpgradeLens/src/index.mjs" in z.namelist()
            assert "UpgradeLens/dist/cli.cjs" in z.namelist()
            assert not any("/.git/" in s or "/.env" in s or "/node_modules/" in s for s in z.namelist())
        page.locator("#from").click()
        page.locator("#from-list [data-version='1.132.3']").click()
        expect(page.locator("#status")).to_contain_text("No known stops")
        page.locator("#from").fill("1.131.0")
        page.locator("#from").press("Enter")
        page.locator("#checks input[type=checkbox]").first.check()
        expect(page.locator("#completed")).to_contain_text("1")
        page.reload()
        expect(page.locator("#checks input[type=checkbox]").first).to_be_checked()
        page.locator("#language").click()
        expect(page.locator("h1")).to_contain_text("升级")
        capture("chinese")
        page.locator("#guide").click()
        expect(page.locator("dialog[open]")).to_be_visible()
        page.keyboard.press("Escape")
        page.locator("#project").select_option("gitlab")
        expect(page.locator("#route")).to_contain_text("18.2.8")
        page.locator("#project").select_option("nextcloud")
        expect(page.locator("#route")).to_contain_text("33.0.12")
        capture("many")
        page.locator("#project").select_option("immich")
        page.locator("#to").fill("1.0.0")
        page.locator("#to").press("Enter")
        expect(page.locator("#error")).to_be_visible()
        page.locator("#to").fill("4.0.1")
        page.locator("#to").press("Enter")
        expect(page.locator("#error")).to_be_hidden()
        page.locator("#open-config").click()
        page.locator("#config").set_input_files({"name":".env","mimeType":"text/plain","buffer": b"DB_VECTOR_EXTENSION=pgvecto.rs\nSECRET=not-a-public-value"})
        page.locator("#apply-config").click()
        expect(page.locator("#checks")).to_contain_text("pgvecto.rs")
        page.locator("#filters button[data-type='optional']").click()
        assert page.locator("article").count()==2
        page.locator("#filters button[data-type='all']").click()
        capture("config")
        page.locator("#export").click()
        with page.expect_download() as d:
            page.locator("#save-md").click()
        contents = d.value.path().read_text(encoding="utf8")
        assert "pgvecto.rs" in contents and "not-a-public-value" not in contents
        page.locator("#open-config").click()
        page.locator("#clear").click()
        expect(page.locator("[data-id='legacy-vector']")).to_have_count(0)
        expect(page.locator("[data-id='vector']")).to_have_count(1)
        page.locator("#theme").click()
        page.locator("#project").select_option("gitlab")
        page.locator("#from").fill("17.5.0")
        page.locator("#to").fill("19.7.0")
        page.locator("#to").press("Enter")
        page.wait_for_timeout(320)
        expect(page.locator("#to-list")).to_be_hidden()
        capture("long")
        page.goto(url+"#project=nextcloud&from=31.0.14&to=35.0.4&lang=en&embed=1")
        expect(page.locator("#route")).to_contain_text("33.0.12")
        expect(page.locator("header")).to_be_hidden()
        assert not errors,errors
        assert all(r.startswith(("data:",url.split("#")[0])) for r in requests),requests
        page.close()
    browser.close()
    print("Browser checks passed on desktop and mobile viewports.")
