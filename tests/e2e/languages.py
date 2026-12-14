from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as api:
    browser = api.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width": 360, "height": 800})
    page.set_default_timeout(4000)
    page.route("http://localhost/demo", lambda route: route.fulfill(
        content_type="text/html", body=Path("demo/index.html").read_text()))
    page.goto("http://localhost/demo")
    page.get_by_text("الملايين الصامتة").wait_for()
    page.get_by_text("متابعة", exact=True).click()
    page.get_by_text("English", exact=True).click()
    page.get_by_text("Five years of growth").wait_for()
    assert page.locator("html").get_attribute("dir") == "ltr"
    page.reload()
    page.get_by_text("Skip intro").click()
    page.locator("input").fill("٩٥٬٠٠٠٬٠٠٠")
    page.locator("select").select_option("independent")
    page.get_by_text("العربية", exact=True).click()
    assert page.locator("html").get_attribute("dir") == "rtl"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.get_by_text("إرسال النتيجة").click()
    page.get_by_text("اكتملت المراجعة", exact=False).wait_for()
    page.get_by_text("English", exact=True).click()
    page.route("http://localhost/ar.html*", lambda route: route.fulfill(
        content_type="text/html", body=Path("demo/ar.html").read_text()))
    page.goto("http://localhost/ar.html")
    page.get_by_text("إعادة المقدّمة").click()
    page.get_by_text("الملايين الصامتة").wait_for()
    assert page.evaluate("localStorage.getItem('detective.lang')") == "ar"
    for _ in range(6):
        text = page.locator("main").inner_text()
        assert not any(c.isascii() and c.isalpha() for c in text), text
        page.locator(".primary").click()
    page.get_by_text("تعرّف على المستشفى").wait_for()
    page.get_by_text("English", exact=True).click()
    page.reload()
    page.get_by_text("Annual reports",exact=True).wait_for()
    browser.close()
