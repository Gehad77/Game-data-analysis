"""Run against the development server with Playwright and Chromium installed."""
from uuid import uuid4
from playwright.sync_api import sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(base_url="http://localhost:3000")
    page.set_default_timeout(20000)
    page.goto("/")
    page.get_by_role("button", name="English").click()
    page.get_by_text("Start investigation").click()
    email = f"{uuid4()}@example.org"
    password = uuid4().hex
    for action in ["Create account", "Sign in"]:
        page.wait_for_selector("form button:enabled")
        page.get_by_label("Email address").fill(email)
        page.get_by_label("Password", exact=True).fill(password)
        page.get_by_role("button", name=action).click()
        page.get_by_text(email).wait_for()
        page.get_by_text("The Silent Millions").wait_for()
        if action == "Create account":
            page.get_by_text("Open case", exact=True).click()
            for _ in range(5):
                page.get_by_text("Continue", exact=True).click()
            page.get_by_text("Open investigation").click()
            page.locator("input[name=profit]").fill("95000000")
            page.locator("select").select_option("independent")
            page.get_by_text("Submit finding").click()
            page.get_by_text("✓ FINDING SAVED").wait_for()
            page.reload()
            page.get_by_text("✓ FINDING SAVED").wait_for()
            page.set_viewport_size({"width":390,"height":844})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.get_by_text("Replay intro").click()
            page.get_by_text("Skip intro").click()
        else:
            page.get_by_text("1 of 9 missions complete").wait_for()
        page.get_by_text("Sign out").click()
        page.wait_for_url("**/login")
    page.set_viewport_size({"width":390,"height":844})
    page.goto("/")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    browser.close()
