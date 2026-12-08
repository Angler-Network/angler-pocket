"""Write the session open and close times (UTC) of each exchange to data/market-sessions.json.

Run from apps/api:  uv run --with exchange_calendars python scripts/generate-market-sessions.py

The sessions come from the maintained exchange_calendars package: weekends, holidays and early closes are its data,
not ours. The window starts HISTORY_DAYS back, so the news of the last days still finds its last close, and ends at
the last session the package knows.
"""

import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

import exchange_calendars as xcals

EXCHANGES = ["XNYS", "XNAS"]
HISTORY_DAYS = 30
OUTPUT = Path(__file__).resolve().parent.parent / "data" / "market-sessions.json"


def utc(timestamp) -> str:
    return timestamp.tz_convert("UTC").strftime("%Y-%m-%dT%H:%M:%SZ")


def sessions(code: str, start: datetime) -> list[list[str]]:
    calendar = xcals.get_calendar(code)
    days = calendar.sessions_in_range(start.strftime("%Y-%m-%d"), calendar.last_session)
    return [[utc(calendar.session_open(day)), utc(calendar.session_close(day))] for day in days]


def render(document: dict) -> str:
    """One session per line, so a regeneration shows as a small diff."""
    blocks = [
        f'    "{code}": [\n' + ",\n".join(f"      {json.dumps(row)}" for row in rows) + "\n    ]"
        for code, rows in document["exchanges"].items()
    ]
    head = f'  "source": {json.dumps(document["source"])},\n  "generatedAt": {json.dumps(document["generatedAt"])},\n'
    return "{\n" + head + '  "exchanges": {\n' + ",\n".join(blocks) + "\n  }\n}\n"


def main() -> None:
    now = datetime.now(timezone.utc)
    document = {
        "source": f"exchange_calendars {xcals.__version__}",
        "generatedAt": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "exchanges": {code: sessions(code, now - timedelta(days=HISTORY_DAYS)) for code in EXCHANGES},
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(render(document))
    for code, rows in document["exchanges"].items():
        print(f"{code}: {len(rows)} sessions, {rows[0][0]} to {rows[-1][1]}")


if __name__ == "__main__":
    main()
