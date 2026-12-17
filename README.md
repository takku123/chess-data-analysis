# Chess.com Rapid Country Analytics

Interactive dashboard to analyze **rapid** games on Chess.com by opponent country—showing Win %, Draw %, and Loss % with sortable bar graphs and game-level drill-downs.

## Single-Click Launch

Double-click **`Launch Dashboard.bat`** (recommended):
- Starts the local Python server and opens the dashboard automatically in your browser.
- Enables live **Refresh Rapid Games** directly from the UI for `shivendra02467` or any other Chess.com username.

Alternatively, double-click **`index.html`** to open the pre-loaded dashboard directly in your browser without running any server.

## Manual CLI Refresh

```powershell
python fetch_data.py --username shivendra02467 --time-class rapid
```

## Project Structure

- `Launch Dashboard.bat` — Single-click launcher (starts `server.py` and opens browser)
- `server.py` — Local HTTP server + `/api/refresh` & `/api/status` endpoints
- `fetch_data.py` — Chess.com Public API fetcher with local caching (`cache/`)
- `index.html`, `styles.css`, `app.js` — Interactive dashboard with Canvas bar graphs & sortable table
- `data/dashboard_data.json` & `data/dashboard_data.js` — Generated dataset for `shivendra02467`
