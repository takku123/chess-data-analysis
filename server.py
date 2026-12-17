"""
Lightweight local server for the Chess.com Country Analytics Dashboard.

Serves the static frontend and exposes /api/refresh & /api/status endpoints
so you can refresh data or analyze another username directly from the UI.
"""

from __future__ import annotations

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import socket
import threading
import urllib.parse
import webbrowser

from fetch_data import build_dataset

BASE_DIR = Path(__file__).resolve().parent

_REFRESH_LOCK = threading.Lock()
_REFRESH_STATE = {
    "status": "idle",
    "message": "Ready",
    "username": "shivendra02467",
    "error": None,
}


def _run_refresh(username: str, time_class: str) -> None:
    try:
        def on_progress(msg: str) -> None:
            with _REFRESH_LOCK:
                _REFRESH_STATE["message"] = msg

        payload = build_dataset(username, time_class, BASE_DIR, progress_cb=on_progress)
        with _REFRESH_LOCK:
            _REFRESH_STATE["status"] = "done"
            _REFRESH_STATE["username"] = payload["username"]
            _REFRESH_STATE["message"] = f"Loaded {payload['total_games']} {time_class} games."
            _REFRESH_STATE["error"] = None
    except Exception as exc:  # noqa: BLE001
        with _REFRESH_LOCK:
            _REFRESH_STATE["status"] = "error"
            _REFRESH_STATE["error"] = str(exc)
            _REFRESH_STATE["message"] = f"Error: {exc}"


class DashboardHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        # Keep console output clean
        return

    def _send_json(self, status_code: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/status":
            with _REFRESH_LOCK:
                self._send_json(200, dict(_REFRESH_STATE))
            return
        if parsed.path == "/api/data":
            json_path = BASE_DIR / "data" / "dashboard_data.json"
            if not json_path.exists():
                self._send_json(404, {"error": "No data file found yet. Click Refresh to fetch."})
                return
            data = json_path.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
            return
        if parsed.path == "/":
            self.path = "/index.html"
        super().do_GET()

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/refresh":
            self._send_json(404, {"error": "Not found"})
            return

        length = int(self.headers.get("Content-Length", "0") or 0)
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            req_body = json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError:
            req_body = {}

        username = (req_body.get("username") or "shivendra02467").strip()
        time_class = (req_body.get("time_class") or "rapid,bullet").strip()

        with _REFRESH_LOCK:
            if _REFRESH_STATE["status"] == "running":
                self._send_json(409, dict(_REFRESH_STATE))
                return
            _REFRESH_STATE["status"] = "running"
            _REFRESH_STATE["username"] = username
            _REFRESH_STATE["message"] = f"Starting fetch for {username}..."
            _REFRESH_STATE["error"] = None

        thread = threading.Thread(target=_run_refresh, args=(username, time_class), daemon=True)
        thread.start()
        self._send_json(202, {"status": "running", "message": _REFRESH_STATE["message"]})


def find_free_port(preferred: int = 8765) -> int:
    for port in range(preferred, preferred + 50):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            if sock.connect_ex(("127.0.0.1", port)) != 0:
                return port
    return 0


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Chess.com Country Analytics Dashboard server.")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--open", action="store_true", help="Open dashboard in default browser")
    args = parser.parse_args()

    port = find_free_port(args.port)
    server = ThreadingHTTPServer(("127.0.0.1", port), DashboardHandler)
    actual_port = server.server_address[1]
    url = f"http://127.0.0.1:{actual_port}/"
    print(f"Chess.com Country Analytics running at {url}", flush=True)
    print("Press Ctrl+C to stop the server.", flush=True)

    if args.open:
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")
        server.server_close()


if __name__ == "__main__":
    main()
