# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright==1.66.1"]
# ///
"""Black-box multiplayer test. Uses only the public site and synthetic cards."""
import os
import re
import time
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

URL = os.getenv("GAME_URL", "https://monopolywfriends.vercel.app").rstrip("/")
NAMES = ["Mira", "Jules"]
STORIES = [
    ["Saw whales at Baker Beach", "My cat tried karaoke", "Brought two left shoes"],
    ["Planted a lemon tree", "Lost a staring contest with a pigeon", "Forgot the tent poles"],
]
AUTHORS = {f'“{story}”': author for author, stories in enumerate(STORIES) for story in stories}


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
    page.locator(".tile-info").tap()
    print("3D board drag, pinch, reset and tile tap passed", flush=True)


def wait_for_roll(pages):
    # Waymo and Demo Day can resolve without a card, including back-to-back skips.
    until = time.monotonic() + 30
    while time.monotonic() < until:
        for index, page in enumerate(pages):
            if button(page, "Roll the die").is_visible():
                return index
        pages[0].wait_for_timeout(120)
    raise AssertionError("No player received the next roll")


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
        button(page, "Enter lobby").click()
        expect(page.locator("textarea")).to_have_count(3)
        for j, story in enumerate(STORIES[i]):
            expect(button(page, "Save my cards")).to_be_disabled()
            page.locator("textarea").nth(j).fill(story)
        expect(button(page, "Save my cards")).to_be_enabled()
        if i == 1:
            expect(button(host, "Start game")).to_be_disabled()
        button(page, "Save my cards").click()
        expect(button(page, "Edit my 3 cards")).to_be_visible()
    expect(host.get_by_text("2/2 ready")).to_be_visible()
    expect(button(guest, "Start game")).to_have_count(0)
    button(host, "Start game").click()
    for page in pages:
        expect(page.locator(".tile")).to_have_count(20)
    print("Room, join code, three cards each, readiness and host start passed", flush=True)
    check_board(guest)

    seen = set()
    for turn in range(1, 81):
        roller = wait_for_roll(pages)
        button(pages[roller], "Roll the die").click()
        # Wait on the roller's screen, where a stale roll button must disappear.
        page = pages[roller]
        expect(button(page, "Roll the die")).to_have_count(0)
        page.locator(".moment, .panel > b").first.wait_for()
        if not page.locator(".moment").count():
            continue
        story = page.locator("blockquote").inner_text()
        assert story in AUTHORS and story not in seen, "Unexpected or repeated card"
        author = AUTHORS[story]
        assert roller != author, "Roller drew their own story"
        writer, voter = pages[author], pages[roller]
        expect(writer.locator("blockquote")).to_have_text(story)
        expect(button(writer, "It’s me")).to_be_disabled()
        expect(writer.locator(".options button")).to_have_count(0)
        expect(voter.locator(".moment h2")).to_have_count(0)
        expect(voter.locator(".options button")).to_have_count(1)
        voter.locator(".options button").filter(has_text=NAMES[author]).click()
        expect(button(writer, "It’s me")).to_be_enabled()
        if not seen:
            voter.reload(wait_until="networkidle")
            expect(voter.locator("blockquote")).to_have_text(story)
            expect(voter.get_by_text(re.compile("You picked"))).to_contain_text(NAMES[author])
            print("Mid-turn reload restored the seat and private guess", flush=True)
        button(writer, "It’s me").click()
        for p in pages:
            expect(p.locator(".moment h2")).to_contain_text(NAMES[author])
            expect(p.get_by_text(f"{NAMES[roller]} guessed right")).to_be_visible()
            expect(button(p, "Next")).to_be_enabled()
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        seen.add(story)
        button(pages[len(seen) % 2], "Next").click()
        for p in pages:
            expect(p.locator(".moment")).to_have_count(0)
        if len(seen) == len(AUTHORS):
            break
    assert seen == set(AUTHORS)
    for p in pages:
        expect(p.get_by_role("heading", name="That’s the game")).to_be_visible()
    print(f"PASS {URL}: both seats finished all {len(seen)} unique stories in {turn} rolls")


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
