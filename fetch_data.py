"""
Fetch and aggregate Chess.com rapid games by opponent country.

Uses only Python standard library modules, caches past monthly archives,
opponent profiles, and country metadata locally, and writes both JSON and JS
data bundles for the dashboard.
"""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
import json
from pathlib import Path
import random
import re
import threading
import time
import urllib.error
import urllib.request

API_BASE = "https://api.chess.com/pub"
USER_AGENT = "ChessCountryAnalytics/1.0 (local-dashboard; username=shivendra02467)"

WIN_RESULTS = {"win"}
DRAW_RESULTS = {
    "agreed",
    "repetition",
    "stalemate",
    "insufficient",
    "50move",
    "timevsinsufficient",
}
LOSS_RESULTS = {
    "checkmated",
    "timeout",
    "resigned",
    "abandoned",
    "lose",
    "kingofthehill",
    "threecheck",
    "bughousepartnerlose",
}

# Fallback ISO alpha-2 country names for common & Chess.com-specific codes
COUNTRY_FALLBACKS = {
    "XX": "International",
    "XE": "England",
    "XS": "Scotland",
    "XW": "Wales",
    "XI": "Northern Ireland",
    "XG": "Galicia",
    "XC": "Catalonia",
    "XB": "Basque Country",
    "XK": "Kosovo",
}

_THREAD_LOCAL = threading.local()


def fetch_json(url: str, max_retries: int = 5) -> dict:
    """Fetch JSON from URL with polite retries and 429 rate-limit backoff."""
    delay = 0.6
    for attempt in range(max_retries):
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            if exc.code == 404:
                return {}
            if exc.code in (429, 500, 502, 503, 504) and attempt < max_retries - 1:
                retry_after = exc.headers.get("Retry-After")
                sleep_for = float(retry_after) if retry_after and retry_after.isdigit() else delay
                time.sleep(sleep_for + random.uniform(0.1, 0.5))
                delay *= 1.8
                continue
            raise
        except (urllib.error.URLError, TimeoutError):
            if attempt < max_retries - 1:
                time.sleep(delay + random.uniform(0.1, 0.4))
                delay *= 1.6
                continue
            raise
    return {}


def classify_outcome(player_result: str, opp_result: str) -> str:
    """Map Chess.com result strings to 'win', 'loss', or 'draw'."""
    p_res = (player_result or "").lower()
    o_res = (opp_result or "").lower()
    if p_res in WIN_RESULTS:
        return "win"
    if p_res in LOSS_RESULTS or o_res in WIN_RESULTS:
        return "loss"
    if p_res in DRAW_RESULTS or o_res in DRAW_RESULTS:
        return "draw"
    return "draw"


def iso_to_flag(code: str) -> str:
    """Convert a 2-letter ISO code into a flag emoji (or globe for special codes)."""
    if not code or len(code) != 2 or code.startswith("X"):
        return "🌐"
    upper = code.upper()
    if not ("A" <= upper[0] <= "Z" and "A" <= upper[1] <= "Z"):
        return "🌐"
    return chr(0x1F1E6 + ord(upper[0]) - ord("A")) + chr(0x1F1E6 + ord(upper[1]) - ord("A"))


def load_json_file(path: Path, default: dict) -> dict:
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            return dict(default)
    return dict(default)


def save_json_file(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")


def extract_country_code(country_url: str | None) -> str:
    if not country_url:
        return "XX"
    return country_url.rstrip("/").split("/")[-1].upper() or "XX"


_ECO_TAG_RE = re.compile(r'^\[ECO\s+"([^"]+)"\]', re.MULTILINE)
_ECO_URL_TAG_RE = re.compile(r'^\[ECOUrl\s+"([^"]+)"\]', re.MULTILINE)
_PGN_COMMENT_RE = re.compile(r"\{[^}]*\}")
_PGN_VARIATION_RE = re.compile(r"\([^)]*\)")
_MOVE_NUM_RE = re.compile(r"^\d+\.+$")
_OPENING_MOVE_TAIL_RE = re.compile(r"(?:-with-\d+.*|(?:-|\.\.\.)\d+\..*)$")


def parse_opening_slug(eco_url: str) -> tuple[str, str]:
    """Return (opening_name, opening_full) from a Chess.com ECO opening URL."""
    if not eco_url:
        return "Unknown Opening", "Unknown Opening"
    slug = eco_url.rstrip("/").split("/")[-1]
    if not slug:
        return "Unknown Opening", "Unknown Opening"

    full_clean = slug.replace("-", " ").strip()
    base_slug = _OPENING_MOVE_TAIL_RE.sub("", slug).strip("-.")
    base_clean = base_slug.replace("-", " ").strip() or full_clean
    return base_clean, full_clean


def extract_pgn_info(game: dict) -> dict:
    """Extract ECO code, opening names, and space-separated SAN moves from a game."""
    pgn = game.get("pgn") or ""
    eco_match = _ECO_TAG_RE.search(pgn)
    eco_code = eco_match.group(1).strip() if eco_match else ""

    eco_url = game.get("eco") or ""
    if not eco_url:
        url_match = _ECO_URL_TAG_RE.search(pgn)
        if url_match:
            eco_url = url_match.group(1).strip()

    opening_name, opening_full = parse_opening_slug(eco_url)

    # Extract movetext section after blank line
    split_idx = pgn.find("\n\n")
    movetext = pgn[split_idx + 2 :] if split_idx != -1 else pgn
    movetext = _PGN_COMMENT_RE.sub(" ", movetext)
    while "(" in movetext and ")" in movetext:
        cleaned = _PGN_VARIATION_RE.sub(" ", movetext)
        if cleaned == movetext:
            break
        movetext = cleaned

    san_tokens: list[str] = []
    for tok in movetext.split():
        if _MOVE_NUM_RE.match(tok):
            continue
        if tok in ("1-0", "0-1", "1/2-1/2", "*"):
            continue
        if tok.startswith("$"):
            continue
        # Handle tokens like "1.e4" without space
        if "." in tok and tok[0].isdigit():
            tok = tok.split(".")[-1]
        if tok:
            san_tokens.append(tok)

    return {
        "eco_code": eco_code,
        "opening_name": opening_name,
        "opening_full": opening_full,
        "moves": " ".join(san_tokens),
    }


def build_dataset(
    username: str,
    time_class: str,
    base_dir: Path,
    progress_cb=None,
) -> dict:
    """Fetch archives, filter games, resolve opponent countries, and write outputs."""
    username_clean = username.strip().lower()
    allowed_time_classes = {
        tc.strip().lower() for tc in str(time_class or "rapid,bullet").split(",") if tc.strip()
    }
    if not allowed_time_classes:
        allowed_time_classes = {"rapid", "bullet"}
    tc_label = ", ".join(sorted(allowed_time_classes))
    cache_dir = base_dir / "cache"
    data_dir = base_dir / "data"
    cache_dir.mkdir(parents=True, exist_ok=True)
    data_dir.mkdir(parents=True, exist_ok=True)

    archives_cache_dir = cache_dir / "archives" / username_clean
    archives_cache_dir.mkdir(parents=True, exist_ok=True)

    players_cache_path = cache_dir / "players.json"
    countries_cache_path = cache_dir / "countries.json"
    players_cache: dict[str, dict] = load_json_file(players_cache_path, {})
    countries_cache: dict[str, dict] = load_json_file(countries_cache_path, {})

    def log(msg: str) -> None:
        if progress_cb:
            progress_cb(msg)
        else:
            print(msg, flush=True)

    log(f"Fetching profile and archive list for '{username_clean}'...")
    profile = fetch_json(f"{API_BASE}/player/{username_clean}")
    if not profile:
        raise ValueError(f"Chess.com player '{username_clean}' not found.")

    archives_resp = fetch_json(f"{API_BASE}/player/{username_clean}/games/archives")
    archive_urls: list[str] = archives_resp.get("archives", [])
    if not archive_urls:
        raise ValueError(f"No game archives found for '{username_clean}'.")

    now_utc = datetime.now(timezone.utc)
    current_ym = f"{now_utc.year:04d}-{now_utc.month:02d}"

    def load_archive(url: str) -> list[dict]:
        parts = url.rstrip("/").split("/")
        ym = f"{parts[-2]}-{parts[-1]}"
        cache_file = archives_cache_dir / f"{ym}.json"
        # Past months are immutable; current month is always refreshed
        if ym != current_ym and cache_file.exists():
            try:
                return json.loads(cache_file.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError):
                pass
        data = fetch_json(url)
        games = data.get("games", [])
        if ym != current_ym:
            cache_file.write_text(json.dumps(games, ensure_ascii=False), encoding="utf-8")
        return games

    log(f"Found {len(archive_urls)} monthly archives. Downloading/reading {tc_label} games...")
    all_filtered_games: list[dict] = []
    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = {pool.submit(load_archive, url): url for url in archive_urls}
        for fut in as_completed(futures):
            games = fut.result()
            for g in games:
                if (g.get("time_class") or "").lower() not in allowed_time_classes:
                    continue
                white = g.get("white") or {}
                black = g.get("black") or {}
                w_user = (white.get("username") or "").lower()
                b_user = (black.get("username") or "").lower()
                if w_user != username_clean and b_user != username_clean:
                    continue
                all_filtered_games.append(g)

    log(f"Collected {len(all_filtered_games)} {tc_label} games. Identifying unique opponents...")
    opponents_needed: set[str] = set()
    parsed_games: list[dict] = []
    seen_uuids: set[str] = set()

    for g in all_filtered_games:
        uuid = g.get("uuid") or g.get("url")
        if uuid and uuid in seen_uuids:
            continue
        if uuid:
            seen_uuids.add(uuid)

        white = g["white"]
        black = g["black"]
        is_white = (white.get("username") or "").lower() == username_clean
        me = white if is_white else black
        opp = black if is_white else white

        opp_user = (opp.get("username") or "").lower()
        if not opp_user:
            continue

        if opp_user not in players_cache:
            opponents_needed.add(opp_user)

        outcome = classify_outcome(me.get("result", ""), opp.get("result", ""))
        pgn_info = extract_pgn_info(g)
        parsed_games.append(
            {
                "url": g.get("url", ""),
                "end_time": g.get("end_time", 0),
                "rated": bool(g.get("rated", False)),
                "time_class": (g.get("time_class") or "").lower(),
                "time_control": str(g.get("time_control", "")),
                "rules": g.get("rules", "chess"),
                "color": "white" if is_white else "black",
                "my_rating": me.get("rating", 0),
                "my_result": me.get("result", ""),
                "opp_username": opp.get("username", opp_user),
                "opp_key": opp_user,
                "opp_rating": opp.get("rating", 0),
                "opp_result": opp.get("result", ""),
                "outcome": outcome,
                "eco_code": pgn_info["eco_code"],
                "opening_name": pgn_info["opening_name"],
                "opening_full": pgn_info["opening_full"],
                "moves": pgn_info["moves"],
            }
        )

    if opponents_needed:
        log(f"Fetching profiles for {len(opponents_needed)} new opponents (cached: {len(players_cache)})...")
        completed_count = 0
        total_needed = len(opponents_needed)

        def fetch_player_country(opp_key: str) -> tuple[str, dict]:
            p_data = fetch_json(f"{API_BASE}/player/{opp_key}")
            code = extract_country_code(p_data.get("country"))
            return opp_key, {"country_code": code}

        with ThreadPoolExecutor(max_workers=8) as pool:
            futures = [pool.submit(fetch_player_country, opp_key) for opp_key in opponents_needed]
            for fut in as_completed(futures):
                opp_key, info = fut.result()
                players_cache[opp_key] = info
                completed_count += 1
                if completed_count % 100 == 0 or completed_count == total_needed:
                    log(f"Resolved {completed_count}/{total_needed} opponent profiles...")
                if completed_count % 500 == 0:
                    save_json_file(players_cache_path, players_cache)

        save_json_file(players_cache_path, players_cache)

    # Resolve any unknown country names from Chess.com /pub/country/{code}
    needed_codes = {
        players_cache.get(g["opp_key"], {}).get("country_code", "XX")
        for g in parsed_games
    }
    missing_codes = [c for c in needed_codes if c not in countries_cache]
    if missing_codes:
        log(f"Resolving {len(missing_codes)} country names...")

        def fetch_country_name(code: str) -> tuple[str, dict]:
            if code in COUNTRY_FALLBACKS:
                return code, {"code": code, "name": COUNTRY_FALLBACKS[code], "flag": iso_to_flag(code)}
            c_data = fetch_json(f"{API_BASE}/country/{code}")
            name = c_data.get("name") or COUNTRY_FALLBACKS.get(code) or code
            return code, {"code": code, "name": name, "flag": iso_to_flag(code)}

        with ThreadPoolExecutor(max_workers=8) as pool:
            for code, info in pool.map(fetch_country_name, missing_codes):
                countries_cache[code] = info
        save_json_file(countries_cache_path, countries_cache)

    # Attach country code to each parsed game and sort newest first
    for g in parsed_games:
        code = players_cache.get(g["opp_key"], {}).get("country_code", "XX")
        g["country_code"] = code
        del g["opp_key"]

    parsed_games.sort(key=lambda item: item["end_time"], reverse=True)

    user_country_code = extract_country_code(profile.get("country"))
    if user_country_code not in countries_cache:
        c_data = fetch_json(f"{API_BASE}/country/{user_country_code}")
        countries_cache[user_country_code] = {
            "code": user_country_code,
            "name": c_data.get("name") or COUNTRY_FALLBACKS.get(user_country_code) or user_country_code,
            "flag": iso_to_flag(user_country_code),
        }
        save_json_file(countries_cache_path, countries_cache)

    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "username": profile.get("username", username_clean),
        "player_url": profile.get("url", f"https://www.chess.com/member/{username_clean}"),
        "player_country": countries_cache.get(user_country_code, {"code": user_country_code, "name": user_country_code, "flag": "🌐"}),
        "time_class": ",".join(sorted(allowed_time_classes)),
        "time_classes": sorted(allowed_time_classes),
        "total_games": len(parsed_games),
        "countries": countries_cache,
        "games": parsed_games,
    }

    json_path = data_dir / "dashboard_data.json"
    js_path = data_dir / "dashboard_data.js"
    json_path.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    js_path.write_text(
        "window.__CHESS_DATA__ = " + json.dumps(payload, ensure_ascii=False) + ";\n",
        encoding="utf-8",
    )
    log(f"Saved {len(parsed_games)} {tc_label} games to {json_path}")
    return payload


def main() -> None:
    parser = argparse.ArgumentParser(description="Fetch Chess.com rapid & bullet games and country data.")
    parser.add_argument("--username", default="shivendra02467", help="Chess.com username")
    parser.add_argument(
        "--time-class",
        default="rapid,bullet",
        help="Comma-separated Chess.com time_class filter (default: rapid,bullet)",
    )
    args = parser.parse_args()

    base_dir = Path(__file__).resolve().parent
    build_dataset(args.username, args.time_class, base_dir)


if __name__ == "__main__":
    main()
