"""Write the session open and close times (UTC) of each exchange to data/market-sessions.json.

Run from apps/api, with the pinned package version:

    uv run --with exchange_calendars==4.13.4 python scripts/tools/generate-market-sessions.py

The sessions come from the maintained exchange_calendars package: weekends, holidays and early closes are its data,
not ours. The window is rolling and depends only on the day of the run: it starts HISTORY_DAYS before that day, so the
news of the last days still finds its last close and the gap model finds a year of past sessions to fit on, and ends
FUTURE_DAYS after it. Two runs on the same day write the
same sessions.
"""

import json
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import exchange_calendars as xcals

EXCHANGES = ["XNYS"]
PINNED_VERSION = "4.13.4"
HISTORY_DAYS = 400
FUTURE_DAYS = 365
OUTPUT = Path(__file__).resolve().parent.parent.parent / "data" / "market-sessions.json"


def utc(timestamp) -> str:
    return timestamp.tz_convert("UTC").strftime("%Y-%m-%dT%H:%M:%SZ")


def sessions(code: str, start: date, end: date) -> list[list[str]]:
    calendar = xcals.get_calendar(code, start=start, end=end)
    return [[utc(calendar.session_open(day)), utc(calendar.session_close(day))] for day in calendar.sessions]


def render(document: dict) -> str:
    """One session per line, so a regeneration shows as a small diff."""
    blocks = [
        f'    "{code}": [\n' + ",\n".join(f"      {json.dumps(row)}" for row in rows) + "\n    ]"
        for code, rows in document["exchanges"].items()
    ]
    head = f'  "source": {json.dumps(document["source"])},\n  "generatedAt": {json.dumps(document["generatedAt"])},\n'
    return "{\n" + head + '  "exchanges": {\n' + ",\n".join(blocks) + "\n  }\n}\n"


def main() -> None:
    if xcals.__version__ != PINNED_VERSION:
        raise SystemExit(f"exchange_calendars {PINNED_VERSION} is required, found {xcals.__version__}")
    now = datetime.now(timezone.utc)
    start = now.date() - timedelta(days=HISTORY_DAYS)
    end = now.date() + timedelta(days=FUTURE_DAYS)
    document = {
        "source": f"exchange_calendars {xcals.__version__}",
        "generatedAt": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "exchanges": {code: sessions(code, start, end) for code in EXCHANGES},
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(render(document))
    for code, rows in document["exchanges"].items():
        print(f"{code}: {len(rows)} sessions, {rows[0][0]} to {rows[-1][1]}")


if __name__ == "__main__":
    main()
