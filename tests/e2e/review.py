"""Serve demo/ on localhost:4173, then run with system Python + Playwright."""
from playwright.sync_api import sync_playwright

with sync_playwright() as api:
    browser = api.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width":390,"height":844})
    page.set_default_timeout(7000)
    page.goto("http://127.0.0.1:4173/ar.html")
    page.get_by_text("تخطّي المقدّمة").click()
    page.locator("input").fill("٩٥٠٠٠٠٠٠")
    page.locator("select").select_option("independent")
    page.get_by_text("إرسال النتيجة").click()
    join = " FROM ledger JOIN bank USING (ref)"
    for sql,choice in [
        ("SELECT count(distinct upper(trim(ref))),sum(note IS NULL) FROM raw","retain"),
        ("SELECT sum(amount<>confirmed),sum(amount-confirmed)"+join,"verify"),
        ("SELECT sum(amount-confirmed)"+join+" GROUP BY substr(posted,1,4) ORDER BY substr(posted,1,4)","earlier")
    ]:
        page.get_by_text("التالي ·",exact=False).click()
        page.locator("textarea").fill(sql)
        page.get_by_text("تشغيل الاستعلام",exact=False).click()
        page.locator(".lab [role=status] tbody td").first.wait_for()
        values=page.locator(".lab [role=status] tbody td").all_inner_texts()
        assert len(values)==page.locator("input").count()
        for i,v in enumerate(values):
            page.locator("input").nth(i).fill(v)
        page.locator("select").select_option(choice)
        page.get_by_text("تثبيت النتيجة").click()
        page.get_by_text("اكتملت المهمة",exact=False).wait_for()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.reload()
    page.locator('progress[value="4"]').wait_for()
    browser.close()
