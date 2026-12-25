# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright==1.66.1"]
# ///
"""Black-box multiplayer test. Uses only the public site and synthetic players."""
import os
import re
import time
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

URL = os.getenv("GAME_URL", "https://monopolywfriends.vercel.app").rstrip("/")
NAMES = ["Mira", "Jules"]
STORY = "Saw whales at Baker Beach" if os.getenv("TEST_STORY") else None


def button(page, name):
    return page.get_by_role("button", name=name, exact=True)


def check_board(page):
    board = page.locator(".board")
    expect(board).to_have_attribute("data-scene", "ready")
    tile = board.locator(".tile").nth(3)
    initial = tile.bounding_box()
    box = board.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    session = page.context.new_cdp_session(page)

    def touch(event, *points):
        session.send("Input.dispatchTouchEvent", {
            "type": "touch" + event,
            "touchPoints": [{"x": a, "y": b, "id": i + 1} for i, (a, b) in enumerate(points)],
        })

    touch("Start", (x, y))
    for i in range(1, 7):
        touch("Move", (x + 11 * i, y - 7 * i))
    touch("End")
    rotated = tile.bounding_box()
    assert abs(rotated["x"] - initial["x"]) > 10
    expect(page.locator(".tile-info")).to_have_count(0)
    touch("Start", (x - 35, y), (x + 35, y))
    for radius in range(40, 71, 5):
        touch("Move", (x - radius, y), (x + radius, y))
    touch("End")
    zoomed = tile.bounding_box()
    assert zoomed["width"] > rotated["width"] * 1.4, (rotated, zoomed)
    session.detach()
    button(page, "Reset board view").tap()
    assert abs(tile.bounding_box()["x"] - initial["x"]) < 1
    tile.tap()
    expect(page.locator(".tile-info")).to_contain_text("North Beach")
    expect(page.locator(".tile-info")).to_contain_text("$192 · Rent $57")
    expect(page.locator(".tile-info")).to_contain_text("$4,597/mo")
    page.locator(".tile-info").tap()
    print("3D board drag, pinch, reset and tile tap passed", flush=True)


def play(pages):
    host, guest = pages
    host.goto(URL, wait_until="networkidle")
    expect(host).to_have_title("MONOPOLY WITH FRIENDS")
    expect(host.get_by_role("heading", name="MONOPOLY WITH FRIENDS", exact=True)).to_be_visible()
    button(host, "Create game").click()
    expect(host.get_by_label("Your name")).to_be_visible()
    code = parse_qs(urlsplit(host.url).query)["room"][0]
    assert re.fullmatch("[A-Z]{4}", code)
    guest.goto(URL, wait_until="networkidle")
    button(guest, "Join with code").click()
    guest.locator("#code").fill(code.lower())
    button(guest, "Join game").click()

    for i, page in enumerate(pages):
        print("Joining", NAMES[i], flush=True)
        page.get_by_label("Your name").fill(NAMES[i])
        expect(page.locator(".tokens button")).to_have_count(8)
        if i == 0:
            button(page, "Green").click()
        else:
            expect(button(page, "Green")).to_be_disabled()
            button(page, "Purple").click()
        button(page, "Continue").click()
        expect(page.get_by_role("heading", name="Optional stories")).to_be_visible()
        expect(page.locator("textarea")).to_have_count(3)
        expect(button(page, "Skip stories")).to_be_in_viewport()
        expect(page.get_by_role("heading", name="Lobby")).to_have_count(0)
        if i == 1:
            expect(host.get_by_text("Joining…")).to_be_visible()
            expect(button(host, "Start game")).to_be_disabled()
        if i == 0 and STORY:
            page.locator("textarea").first.fill(STORY)
            button(page, "Save stories").click()
            expect(button(page, "Edit stories (1)")).to_be_visible()
        else:
            button(page, "Skip stories").click()
            expect(button(page, "Add stories (optional)")).to_be_visible()
        expect(page.get_by_role("heading", name="Lobby")).to_be_visible()
    print("Story step before lobby and host readiness passed", flush=True)
    expect(button(guest, "Start game")).to_have_count(0)
    button(host, "Start game").click()
    for page in pages:
        expect(page.locator(".tile")).to_have_count(20)
    check_board(guest)
    for token in ["Green", "Purple"]:
        expect(host.locator(".turn-order").get_by_role("img", name=f"{token} pawn")).to_be_visible()
    bought = traded = False
    for turn in range(1, 25):
        until = time.monotonic() + 20
        while not any(button(p, "Roll the die").is_visible() for p in pages):
            if host.get_by_text(re.compile("Final standings")).count():
                break
            assert time.monotonic() < until, "No player received the next roll"
            host.wait_for_timeout(100)
        if host.get_by_text(re.compile("Final standings")).count():
            break
        player = next(p for p in pages if button(p, "Roll the die").is_visible())
        other = guest if player == host else host
        if bought and not traded:
            player.locator(".portfolio summary").click()
            player.locator(".deal input").first.fill("150")
            button(player, "Make offer").first.click()
            button(other, "Accept").click()
            expect(player.get_by_text(re.compile("bought .* for .150"))).to_be_visible()
            traded = True
            print("Cash trade accepted", flush=True)
        button(player, "Roll the die").click()
        expect(player.locator(".deed")).to_be_visible()
        if turn == 1:
            player.reload(wait_until="networkidle")
            expect(player.locator(".deed")).to_be_visible()
            if STORY:
                expect(player.locator(".memory")).to_contain_text(STORY)
                expect(other.locator(".memory")).to_contain_text(NAMES[0])
            print("Started without required stories and recovered a turn on reload", flush=True)
        if not STORY or turn > 1:
            expect(player.locator(".memory")).to_have_count(0)
        assert player.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if "bankrupt" in player.locator(".deed").inner_text():
            break
        buy = player.get_by_role("button", name=re.compile(r"^Buy "))
        if buy.count() and buy.is_enabled() and not bought:
            monthly = int(re.search(r"\$([0-9,]+)/mo", player.locator(".deed .market-rent").inner_text())[1].replace(",", ""))
            base = (monthly + 40) // 80
            price = 2 * ((monthly + 24) // 48)
            expect(buy).to_have_text(f"Buy ${price}")
            expect(player.locator(".deed-prices b")).to_have_text([f"${price}", f"${base}"])
            buy.click()
            expect(button(player, "End turn")).to_be_visible()
            player.locator(".portfolio summary").click()
            upgrade = player.get_by_role("button", name=re.compile("^Upgrade ")).first
            bonus = (base * 3 + 2) // 4
            expect(upgrade).to_contain_text(f"+${bonus} rent")
            upgrade.click()
            expect(player.locator(".deed")).to_contain_text(f"Rent is now ${base + bonus}")
            player.locator(".portfolio summary").click()
            bought = True
        player.get_by_role("button", name=re.compile("^(End turn|Pass)$")).click()
        expect(player.locator(".deed")).to_have_count(0)
        if turn % 6 == 0:
            print(f"Completed {turn} turns", flush=True)
    for p in pages:
        expect(p.get_by_text(re.compile("Final standings"))).to_be_visible()
    assert bought and traded
    assert host.locator("main h2").inner_text() == guest.locator("main h2").inner_text()
    print(f"PASS {URL}: both players finished with the same result")


if __name__ == "__main__":
    expect.set_options(timeout=15000)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.getenv("BROWSER_CHANNEL", "chrome"), headless=True)
        # browser.new_page creates an isolated context, including separate localStorage.
        pages = [browser.new_page(viewport={"width": w, "height": h}, has_touch=True)
                 for w, h in [(390, 844), (360, 740)]]
        errors = []
        for page in pages:
            page.set_default_timeout(15000)
            page.on("pageerror", lambda err: errors.append(str(err)))
        try:
            play(pages)
            assert not errors, errors
        except Exception:
            for i, page in enumerate(pages):
                print(NAMES[i], page.locator("body").inner_text()[:380], flush=True)
            raise
        finally:
            browser.close()
