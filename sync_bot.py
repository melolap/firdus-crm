import asyncio
import json
import re
from datetime import datetime
import httpx
from bs4 import BeautifulSoup
from playwright.async_api import async_playwright


async def get_ameriabank_rates():
    usd_buy, rub_sell = 357.50, 4.48
    try:
        async with httpx.AsyncClient(timeout=20.0, follow_redirects=True) as client:
            r = await client.get("https://ameriabank.am", headers={"User-Agent": "Mozilla/5.0"})
            txt = BeautifulSoup(r.text, "html.parser").get_text(" ", strip=True)
            um = re.search(r"USD\s+(\d{3}[.,]\d{2})\s+(\d{3}[.,]\d{2})", txt)
            rm = re.search(r"RUB\s+(\d[.,]\d{2})\s+(\d[.,]\d{2})", txt)
            if um and rm:
                usd_buy = float(um.group(1).replace(",", "."))
                rub_sell = float(rm.group(2).replace(",", "."))
    except Exception as e:
        print("Rates fallback:", e)
    return usd_buy, rub_sell


async def scrape_firdus():
    units = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        await page.goto("https://firdusresidence.am", wait_until="networkidle", timeout=60000)
        await page.wait_for_timeout(4000)

        # Собираем все карточки квартир, отрендеренные JS на странице
        cards_text = await page.evaluate("""() => {
            const items = [];
            document.querySelectorAll('a, div, tr, li').forEach(el => {
                const t = (el.innerText || '').trim();
                if (t.includes('$') && (t.includes('м²') || t.includes('m²')) && t.length < 300) {
                    items.push(t);
                }
            });
            return Array.from(new Set(items));
        }""")
        await browser.close()

    idx = 1
    seen = set()
    for txt in cards_text:
        price_m = re.search(r"\$\s*([\d\s,]{5,12})", txt)
        area_m = re.search(r"(\d{2,3}[.,]?\d*)\s*(?:м²|m²)", txt)
        if not price_m or not area_m:
            continue
        price = float(re.sub(r"[^\d.]", "", price_m.group(1)))
        area = float(area_m.group(1).replace(",", "."))
        if price < 30000 or area < 20:
            continue

        lot_m = re.search(r"(?:LOT|Лот)\s*(10|11|14\s*-?\s*A)", txt, re.IGNORECASE)
        lot = f"LOT {lot_m.group(1).upper().replace(' ', '')}" if lot_m else "LOT 10 / 11"

        code_m = re.search(r"([A-ZА-Я]\s*-?\s*\d{1,4})", txt)
        code = code_m.group(1).replace(" ", "") if code_m else f"APT-{idx}"

        key = (lot, code, price)
        if key in seen:
            continue
        seen.add(key)

        floor_m = re.search(r"(\d{1,2})\s*(?:этаж|эт\.|floor)", txt, re.IGNORECASE)
        floor = int(floor_m.group(1)) if floor_m else 5

        rooms_m = re.search(r"(\d)\s*(?:комн|спальн|room)", txt, re.IGNORECASE)
        rooms = int(rooms_m.group(1)) if rooms_m else (1 if area < 65 else (2 if area < 100 else 3))

        status = "Резерв" if re.search(r"(резерв|брон|reserved|booked)", txt, re.IGNORECASE) else "Свободна"
        if re.search(r"(продан|sold)", txt, re.IGNORECASE):
            status = "Продана"

        units.append({
            "id": idx,
            "lot": lot,
            "code": code,
            "rooms": rooms,
            "floor": floor,
            "area": area,
            "price": price,
            "status": status
        })
        idx += 1

    return units


async def main():
    usd_buy, rub_sell = await get_ameriabank_rates()
    units = await scrape_firdus()

    # Сохраняем предыдущие данные, если сайт временно не отдал карточки
    if not units:
        try:
            with open("data.json", "r", encoding="utf-8") as f:
                old = json.load(f)
                units = old.get("units", [])
        except Exception:
            units = []

    payload = {
        "updated_at": datetime.now().strftime("%d.%m.%Y %H:%M UTC"),
        "rates": {"usdBuy": usd_buy, "rubSell": rub_sell},
        "units": units
    }
    with open("data.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"Saved {len(units)} units, USD={usd_buy}, RUB={rub_sell}")


if __name__ == "__main__":
    asyncio.run(main())
