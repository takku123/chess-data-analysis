window.OpeningsModule = (() => {
  "use strict";

  const E = window.ChessEngine;

  // Clean vector SVG chess pieces (white = filled light with dark outline; black = dark with subtle highlight)
  const PIECE_SVGS = {
    K: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#fff" stroke="#111" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/></g></svg>`,
    Q: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"><circle cx="6" cy="12" r="2.75"/><circle cx="14" cy="9" r="2.75"/><circle cx="22.5" cy="8" r="2.75"/><circle cx="31" cy="9" r="2.75"/><circle cx="39" cy="12" r="2.75"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-13.5V25l-7-11 2 12z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/></g></svg>`,
    R: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#fff" stroke="#111" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23"/></g></svg>`,
    B: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#fff" stroke="#111" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5"/></g></svg>`,
    N: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#fff" stroke="#111" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/></g></svg>`,
    P: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    k: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#181c22" stroke="#111" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" stroke="#111"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" stroke="#e2e8f0" stroke-width="1.1"/></g></svg>`,
    q: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#181c22" stroke="#111" stroke-width="1.5" stroke-linejoin="round"><circle cx="6" cy="12" r="2.75"/><circle cx="14" cy="9" r="2.75"/><circle cx="22.5" cy="8" r="2.75"/><circle cx="31" cy="9" r="2.75"/><circle cx="39" cy="12" r="2.75"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-13.5V25l-7-11 2 12z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" stroke="#e2e8f0" stroke-width="1.1"/></g></svg>`,
    r: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#181c22" stroke="#111" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23M14 17h17M14 29.5h17" stroke="#e2e8f0" stroke-width="1.1"/></g></svg>`,
    b: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#181c22" stroke="#111" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke="#e2e8f0" stroke-width="1.2"/></g></svg>`,
    n: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#181c22" stroke="#111" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><circle cx="15" cy="15.5" r="1" fill="#e2e8f0" stroke="none"/></g></svg>`,
    p: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#181c22" stroke="#111" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  };

  const FAMILY_PREFIXES = [
    "Italian Game",
    "Giuoco Piano Game",
    "Ruy Lopez Opening",
    "Sicilian Defense",
    "Caro Kann Defense",
    "French Defense",
    "Scandinavian Defense",
    "Philidor Defense",
    "Scotch Game",
    "Four Knights Game",
    "Three Knights Opening",
    "Queens Gambit Declined",
    "Queens Gambit Accepted",
    "Queens Gambit",
    "Queens Pawn Opening",
    "Kings Pawn Opening",
    "Kings Gambit",
    "Kings Indian Defense",
    "Kings Indian Attack",
    "London System",
    "Vienna Game",
    "Bishops Opening",
    "English Opening",
    "Reti Opening",
    "Petrovs Defense",
    "Pirc Defense",
    "Modern Defense",
    "Alekhines Defense",
    "Dutch Defense",
    "Grunfeld Defense",
    "Nimzo Indian Defense",
    "Benoni Defense",
    "Slav Defense",
    "Semi Slav Defense",
    "Catalan Opening",
    "Birds Opening",
    "Englund Gambit",
    "Danish Gambit",
    "Center Game",
    "Owens Defense",
    "Nimzowitsch Defense",
    "Trompowsky Attack",
    "Torre Attack",
    "Colle System",
    "Evans Gambit",
    "Budapest Gambit",
    "Alapin Sicilian Defense",
    "Closed Sicilian Defense",
    "Smith Morra Gambit",
    "Van Geet Opening",
    "Saragossa Opening",
    "Polish Opening",
    "Grob Opening",
    "Vant Kruijs Opening",
    "Kings Fianchetto Opening",
  ];

  const COLORS = {
    win: "#22c55e",
    draw: "#eab308",
    loss: "#ef4444",
    accent: "#38bdf8",
    grid: "rgba(148, 163, 184, 0.14)",
    text: "#e2e8f0",
    muted: "#94a3b8",
    barBg: "rgba(30, 41, 59, 0.7)",
  };

  const state = {
    raw: null,
    isVisible: false,
    filteredGames: [],
    openingsAgg: [],
    displayedOpenings: [],
    search: "",
    groupBy: "family", // family | line | full | eco
    sortBy: "games_desc",
    minGames: 5,
    timeClassFilter: "all",
    colorFilter: "all",
    ratedFilter: "all",
    dateDays: "all",
    topN: "25",
    chartMode: "stacked_pct",
    hitRegions: { main: [], grouped: [] },

    // Board explorer state
    boardState: E.createInitialState(),
    boardHistory: [], // stack of { state, san, from, to }
    boardFlipped: false,
    boardMode: "play", // play | edit
    selectedSq: -1,
    legalTargets: [],
    editPiece: "P", // P..K, p..k, or "ERASE"
    matchTurn: true,
    posTimeClassFilter: "all",
    posColorFilter: "all",

    // Position index
    indexJobToken: 0,
    indexReady: false,
    posIndexWithTurn: new Map(),
    posIndexAnyTurn: new Map(),
  };

  const els = {
    tabView: document.getElementById("openingsTabView"),
    kpiGames: document.getElementById("opKpiGames"),
    kpiCount: document.getElementById("opKpiCount"),
    kpiWinPct: document.getElementById("opKpiWinPct"),
    kpiWinSub: document.getElementById("opKpiWinSub"),
    kpiLossPct: document.getElementById("opKpiLossPct"),
    kpiLossSub: document.getElementById("opKpiLossSub"),
    kpiWorst: document.getElementById("opKpiWorst"),
    kpiWorstSub: document.getElementById("opKpiWorstSub"),
    kpiBest: document.getElementById("opKpiBest"),
    kpiBestSub: document.getElementById("opKpiBestSub"),

    searchInput: document.getElementById("opSearchInput"),
    groupSelect: document.getElementById("opGroupSelect"),
    sortSelect: document.getElementById("opSortSelect"),
    minGamesInput: document.getElementById("opMinGamesInput"),
    minGamesPresets: document.getElementById("opMinGamesPresets"),
    timeClassFilter: document.getElementById("opTimeClassFilter"),
    colorFilter: document.getElementById("opColorFilter"),
    ratedFilter: document.getElementById("opRatedFilter"),
    dateFilter: document.getElementById("opDateFilter"),
    topNSelect: document.getElementById("opTopNSelect"),
    quickMatchBanner: document.getElementById("opQuickMatchBanner"),

    chartModes: document.getElementById("opChartModes"),
    chartLegend: document.getElementById("opChartLegend"),
    mainBarCanvas: document.getElementById("opMainBarCanvas"),
    groupedBarCanvas: document.getElementById("opGroupedBarCanvas"),
    table: document.getElementById("openingsTable"),
    tableBody: document.getElementById("openingsTableBody"),
    tableSummary: document.getElementById("opTableSummary"),
    exportCsvBtn: document.getElementById("opExportCsvBtn"),

    // Board Explorer
    boardExplorerSection: document.getElementById("boardExplorerSection"),
    posIndexStatus: document.getElementById("posIndexStatus"),
    boardModeTabs: document.getElementById("boardModeTabs"),
    btnUndoMove: document.getElementById("btnUndoMove"),
    btnFlipBoard: document.getElementById("btnFlipBoard"),
    btnResetBoard: document.getElementById("btnResetBoard"),
    btnClearBoard: document.getElementById("btnClearBoard"),
    boardTurnSelect: document.getElementById("boardTurnSelect"),
    piecePalette: document.getElementById("piecePalette"),
    paletteButtons: document.getElementById("paletteButtons"),
    chessboard: document.getElementById("chessboard"),
    currentMoveLine: document.getElementById("currentMoveLine"),
    fenInput: document.getElementById("fenInput"),
    btnLoadFen: document.getElementById("btnLoadFen"),
    btnCopyFen: document.getElementById("btnCopyFen"),
    movesInput: document.getElementById("movesInput"),
    btnLoadMoves: document.getElementById("btnLoadMoves"),
    boardInputError: document.getElementById("boardInputError"),

    posMatchTurnCheck: document.getElementById("posMatchTurnCheck"),
    posTimeClassFilter: document.getElementById("posTimeClassFilter"),
    posColorFilter: document.getElementById("posColorFilter"),
    btnSearchPosition: document.getElementById("btnSearchPosition"),
    posGamesCount: document.getElementById("posGamesCount"),
    posWinPct: document.getElementById("posWinPct"),
    posDrawPct: document.getElementById("posDrawPct"),
    posLossPct: document.getElementById("posLossPct"),
    posAvgRating: document.getElementById("posAvgRating"),
    nextMovesBody: document.getElementById("nextMovesBody"),
    posGamesHeading: document.getElementById("posGamesHeading"),
    posGamesBody: document.getElementById("posGamesBody"),

    tooltip: document.getElementById("chartTooltip"),
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtPct(v) {
    return `${v.toFixed(1)}%`;
  }

  function formatDate(unixSec) {
    if (!unixSec) return "—";
    return new Date(unixSec * 1000).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function getOpeningFamily(openingName) {
    const clean = String(openingName || "Unknown Opening").trim();
    const lower = clean.toLowerCase();
    for (const prefix of FAMILY_PREFIXES) {
      if (lower === prefix.toLowerCase() || lower.startsWith(prefix.toLowerCase() + " ")) {
        return prefix;
      }
    }
    const words = clean.split(/\s+/);
    if (words.length <= 2) return clean;
    return words.slice(0, 2).join(" ");
  }

  function normalizeMoveQuery(str) {
    return String(str || "")
      .replace(/\{[^}]*\}/g, " ")
      .replace(/\d+\.+/g, " ")
      .replace(/[+#!?]+/g, "")
      .trim()
      .replace(/\s+/g, " ");
  }

  function setData(data) {
    state.raw = data;
    recomputeOpenings();
    startPositionIndexing();
  }

  function setVisible(visible) {
    state.isVisible = visible;
    if (visible && state.raw) {
      renderAllCharts();
      renderChessboard();
      searchCurrentBoardPosition();
    }
  }

  function filterGames() {
    const games = state.raw?.games || [];
    const nowSec = Math.floor(Date.now() / 1000);
    const minEndTime =
      state.dateDays === "all" ? 0 : nowSec - Number(state.dateDays) * 86400;
    const rawSearch = state.search.trim();
    const searchLower = rawSearch.toLowerCase();
    const looksLikeMoves =
      rawSearch.length > 0 &&
      (/^(\d+\.)/.test(rawSearch) ||
        /^(e4|d4|c4|Nf3|Nc3|f4|b3|g3|e3|d3)\b/.test(rawSearch));
    const moveQuery = looksLikeMoves ? normalizeMoveQuery(rawSearch).toLowerCase() : "";

    return games.filter((g) => {
      if (state.timeClassFilter !== "all" && g.time_class !== state.timeClassFilter) return false;
      if (state.colorFilter !== "all" && g.color !== state.colorFilter) return false;
      if (state.ratedFilter === "rated" && !g.rated) return false;
      if (state.ratedFilter === "unrated" && g.rated) return false;
      if (minEndTime && (g.end_time || 0) < minEndTime) return false;

      if (searchLower) {
        if (looksLikeMoves && moveQuery) {
          const gMoves = (g.moves || "").replace(/[+#]/g, "").toLowerCase();
          if (gMoves.startsWith(moveQuery)) return true;
        }
        const hay = `${g.eco_code || ""} ${g.opening_name || ""} ${g.opening_full || ""}`.toLowerCase();
        if (!hay.includes(searchLower)) return false;
      }
      return true;
    });
  }

  function getGroupKeyAndLabel(g) {
    if (state.groupBy === "eco") {
      const code = g.eco_code || "???";
      return { key: code, eco: code, label: `${code} — ${getOpeningFamily(g.opening_name)}` };
    }
    if (state.groupBy === "full") {
      const full = g.opening_full || g.opening_name || "Unknown Opening";
      return { key: full, eco: g.eco_code || "", label: full };
    }
    if (state.groupBy === "line") {
      const line = g.opening_name || "Unknown Opening";
      return { key: line, eco: g.eco_code || "", label: line };
    }
    // family
    const fam = getOpeningFamily(g.opening_name);
    return { key: fam, eco: g.eco_code || "", label: fam };
  }

  function aggregateOpenings(games) {
    const map = new Map();

    for (const g of games) {
      const { key, eco, label } = getGroupKeyAndLabel(g);
      let entry = map.get(key);
      if (!entry) {
        entry = {
          key,
          eco,
          name: label,
          games: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          oppRatingSum: 0,
          oppRatingCount: 0,
          sampleMoves: g.moves || "",
          ecoSet: new Set(),
        };
        map.set(key, entry);
      }

      if (g.eco_code) entry.ecoSet.add(g.eco_code);
      entry.games += 1;
      if (g.outcome === "win") entry.wins += 1;
      else if (g.outcome === "loss") entry.losses += 1;
      else entry.draws += 1;

      if (g.opp_rating) {
        entry.oppRatingSum += g.opp_rating;
        entry.oppRatingCount += 1;
      }
      // Prefer a sample game with at least 6 plies
      if (!entry.sampleMoves || (g.moves && g.moves.length > entry.sampleMoves.length && entry.sampleMoves.split(" ").length < 8)) {
        entry.sampleMoves = g.moves || entry.sampleMoves;
      }
    }

    const list = [];
    for (const item of map.values()) {
      item.win_pct = item.games ? (item.wins / item.games) * 100 : 0;
      item.draw_pct = item.games ? (item.draws / item.games) * 100 : 0;
      item.loss_pct = item.games ? (item.losses / item.games) * 100 : 0;
      item.opp_rating = item.oppRatingCount
        ? Math.round(item.oppRatingSum / item.oppRatingCount)
        : 0;
      const ecos = Array.from(item.ecoSet).sort();
      item.ecoDisplay =
        ecos.length === 0 ? "—" : ecos.length === 1 ? ecos[0] : `${ecos[0]}–${ecos[ecos.length - 1]}`;

      if (item.games < state.minGames) continue;
      list.push(item);
    }

    sortOpeningsList(list, state.sortBy);
    return list;
  }

  function sortOpeningsList(list, sortKey) {
    list.sort((a, b) => {
      switch (sortKey) {
        case "games_desc":
          return b.games - a.games || b.win_pct - a.win_pct;
        case "games_asc":
          return a.games - b.games;
        case "loss_pct_desc":
          return b.loss_pct - a.loss_pct || b.games - a.games;
        case "loss_pct_asc":
          return a.loss_pct - b.loss_pct || b.games - a.games;
        case "win_pct_desc":
          return b.win_pct - a.win_pct || b.games - a.games;
        case "win_pct_asc":
          return a.win_pct - b.win_pct || b.games - a.games;
        case "draw_pct_desc":
          return b.draw_pct - a.draw_pct || b.games - a.games;
        case "wins_desc":
          return b.wins - a.wins;
        case "losses_desc":
          return b.losses - a.losses;
        case "draws_desc":
          return b.draws - a.draws;
        case "opp_rating_desc":
          return b.opp_rating - a.opp_rating;
        case "eco_asc":
          return a.ecoDisplay.localeCompare(b.ecoDisplay);
        case "name_asc":
          return a.name.localeCompare(b.name);
        case "name_desc":
          return b.name.localeCompare(a.name);
        default:
          return b.games - a.games;
      }
    });
  }

  function recomputeOpenings() {
    if (!state.raw) return;
    state.filteredGames = filterGames();
    state.openingsAgg = aggregateOpenings(state.filteredGames);
    const limit = state.topN === "all" ? state.openingsAgg.length : Number(state.topN);
    state.displayedOpenings = state.openingsAgg.slice(0, limit);

    renderOpeningKpis();
    renderQuickMatchBanner();
    if (state.isVisible) {
      renderAllCharts();
    }
    renderOpeningsTable();
  }

  function renderQuickMatchBanner() {
    const q = state.search.trim();
    if (!q) {
      els.quickMatchBanner.className = "status-banner info hidden";
      return;
    }
    const gList = state.filteredGames;
    if (!gList.length) {
      els.quickMatchBanner.textContent = `No rapid games found matching "${q}" with your current color/date filters.`;
      els.quickMatchBanner.className = "status-banner error";
      return;
    }
    const wins = gList.filter((g) => g.outcome === "win").length;
    const draws = gList.filter((g) => g.outcome === "draw").length;
    const losses = gList.filter((g) => g.outcome === "loss").length;
    const winPct = ((wins / gList.length) * 100).toFixed(1);
    const lossPct = ((losses / gList.length) * 100).toFixed(1);
    els.quickMatchBanner.textContent = `Yes — you have played "${q}" in ${gList.length} rapid games: ${wins}W (${winPct}%) • ${draws}D • ${losses}L (${lossPct}%).`;
    els.quickMatchBanner.className = "status-banner success";
  }

  function renderOpeningKpis() {
    const games = state.filteredGames;
    const total = games.length;
    let wins = 0;
    let draws = 0;
    let losses = 0;
    for (const g of games) {
      if (g.outcome === "win") wins += 1;
      else if (g.outcome === "loss") losses += 1;
      else draws += 1;
    }

    els.kpiGames.textContent = total.toLocaleString();
    els.kpiCount.textContent = `${state.openingsAgg.length} openings match ≥${state.minGames} games`;
    els.kpiWinPct.textContent = fmtPct(total ? (wins / total) * 100 : 0);
    els.kpiWinSub.textContent = `${wins} wins • ${draws} draws`;
    els.kpiLossPct.textContent = fmtPct(total ? (losses / total) * 100 : 0);
    els.kpiLossSub.textContent = `${losses} losses`;

    if (state.openingsAgg.length > 0) {
      const worst = [...state.openingsAgg].sort(
        (a, b) => b.loss_pct - a.loss_pct || b.games - a.games
      )[0];
      const best = [...state.openingsAgg].sort(
        (a, b) => b.win_pct - a.win_pct || b.games - a.games
      )[0];
      els.kpiWorst.textContent = worst.name;
      els.kpiWorstSub.textContent = `${fmtPct(worst.loss_pct)} loss (${worst.losses}L / ${worst.games}G)`;
      els.kpiBest.textContent = best.name;
      els.kpiBestSub.textContent = `${fmtPct(best.win_pct)} win (${best.wins}W / ${best.games}G)`;
    } else {
      els.kpiWorst.textContent = "No match";
      els.kpiWorstSub.textContent = "Lower Min Games filter";
      els.kpiBest.textContent = "No match";
      els.kpiBestSub.textContent = "Lower Min Games filter";
    }
  }

  function setupHiDPICanvas(canvas, logicalWidth, logicalHeight) {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(logicalWidth * dpr));
    canvas.height = Math.max(1, Math.floor(logicalHeight * dpr));
    canvas.style.width = `${logicalWidth}px`;
    canvas.style.height = `${logicalHeight}px`;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function renderAllCharts() {
    renderOpeningMainChart();
    renderOpeningGroupedChart();
  }

  function renderOpeningMainChart() {
    const canvas = els.mainBarCanvas;
    const container = canvas.parentElement;
    const width = Math.max(520, container.clientWidth - 20);
    const items = state.displayedOpenings;
    state.hitRegions.main = [];

    if (!items.length) {
      const ctx = setupHiDPICanvas(canvas, width, 180);
      ctx.fillStyle = COLORS.muted;
      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("No openings match your current filters.", width / 2, 90);
      return;
    }

    const rowHeight = 34;
    const padTop = 18;
    const padBottom = 28;
    const padLeft = 265;
    const padRight = 140;
    const height = padTop + items.length * rowHeight + padBottom;
    const chartW = Math.max(180, width - padLeft - padRight);
    const ctx = setupHiDPICanvas(canvas, width, height);

    const mode = state.chartMode;
    const maxGames = Math.max(...items.map((d) => d.games), 1);
    els.chartLegend.classList.toggle("hidden", mode !== "stacked_pct");

    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i <= 5; i += 1) {
      const frac = i / 5;
      const x = padLeft + frac * chartW;
      ctx.strokeStyle = COLORS.grid;
      ctx.beginPath();
      ctx.moveTo(x, padTop - 4);
      ctx.lineTo(x, height - padBottom + 4);
      ctx.stroke();

      ctx.fillStyle = COLORS.muted;
      ctx.fillText(
        mode === "games_count" ? String(Math.round(frac * maxGames)) : `${Math.round(frac * 100)}%`,
        x,
        height - 10
      );
    }

    items.forEach((item, idx) => {
      const y = padTop + idx * rowHeight;
      const barH = 22;
      const barY = y + (rowHeight - barH) / 2;

      ctx.fillStyle = COLORS.text;
      ctx.font = "600 12px sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const lbl = item.name.length > 34 ? `${item.name.slice(0, 33)}…` : item.name;
      ctx.fillText(lbl, padLeft - 12, barY + barH / 2);

      ctx.fillStyle = COLORS.barBg;
      ctx.fillRect(padLeft, barY, chartW, barH);

      if (mode === "stacked_pct") {
        const wW = (item.win_pct / 100) * chartW;
        const dW = (item.draw_pct / 100) * chartW;
        const lW = (item.loss_pct / 100) * chartW;

        ctx.fillStyle = COLORS.win;
        ctx.fillRect(padLeft, barY, wW, barH);
        ctx.fillStyle = COLORS.draw;
        ctx.fillRect(padLeft + wW, barY, dW, barH);
        ctx.fillStyle = COLORS.loss;
        ctx.fillRect(padLeft + wW + dW, barY, lW, barH);

        ctx.font = "700 11px sans-serif";
        ctx.textAlign = "center";
        if (wW >= 34) {
          ctx.fillStyle = "#06150c";
          ctx.fillText(`${item.win_pct.toFixed(0)}%`, padLeft + wW / 2, barY + barH / 2);
        }
        if (lW >= 34) {
          ctx.fillStyle = "#1d0606";
          ctx.fillText(`${item.loss_pct.toFixed(0)}%`, padLeft + wW + dW + lW / 2, barY + barH / 2);
        }
      } else if (mode === "loss_pct") {
        ctx.fillStyle = COLORS.loss;
        ctx.fillRect(padLeft, barY, (item.loss_pct / 100) * chartW, barH);
      } else if (mode === "win_pct") {
        ctx.fillStyle = COLORS.win;
        ctx.fillRect(padLeft, barY, (item.win_pct / 100) * chartW, barH);
      } else {
        ctx.fillStyle = COLORS.accent;
        ctx.fillRect(padLeft, barY, (item.games / maxGames) * chartW, barH);
      }

      ctx.fillStyle = COLORS.text;
      ctx.font = "600 11.5px sans-serif";
      ctx.textAlign = "left";
      let rightLabel = "";
      if (mode === "stacked_pct") {
        rightLabel = `${item.games}G (${item.wins}-${item.draws}-${item.losses})`;
      } else if (mode === "loss_pct") {
        rightLabel = `${item.loss_pct.toFixed(1)}% (${item.losses}/${item.games})`;
      } else if (mode === "win_pct") {
        rightLabel = `${item.win_pct.toFixed(1)}% (${item.wins}/${item.games})`;
      } else {
        rightLabel = `${item.games}G (${item.win_pct.toFixed(0)}% W / ${item.loss_pct.toFixed(0)}% L)`;
      }
      ctx.fillText(rightLabel, padLeft + chartW + 10, barY + barH / 2);

      state.hitRegions.main.push({ x: 0, y, w: width, h: rowHeight, item });
    });
  }

  function renderOpeningGroupedChart() {
    const canvas = els.groupedBarCanvas;
    const container = canvas.parentElement;
    const width = Math.max(420, container.clientWidth - 18);
    const height = Math.max(280, container.clientHeight - 18);
    const items = state.displayedOpenings.slice(0, 12);
    state.hitRegions.grouped = [];

    const ctx = setupHiDPICanvas(canvas, width, height);
    if (!items.length) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = "13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("No openings to compare.", width / 2, height / 2);
      return;
    }

    const padTop = 26;
    const padBottom = 86;
    const padLeft = 44;
    const padRight = 18;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    ctx.font = "11px sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let pct = 0; pct <= 100; pct += 25) {
      const y = padTop + chartH - (pct / 100) * chartH;
      ctx.strokeStyle = COLORS.grid;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + chartW, y);
      ctx.stroke();
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(`${pct}%`, padLeft - 8, y);
    }

    const groupW = chartW / items.length;
    const barW = Math.max(8, Math.min(22, (groupW - 12) / 2));

    items.forEach((item, idx) => {
      const groupX = padLeft + idx * groupW;
      const center = groupX + groupW / 2;

      const winH = (item.win_pct / 100) * chartH;
      const winX = center - barW - 1.5;
      const winY = padTop + chartH - winH;
      ctx.fillStyle = COLORS.win;
      ctx.fillRect(winX, winY, barW, winH);

      const lossH = (item.loss_pct / 100) * chartH;
      const lossX = center + 1.5;
      const lossY = padTop + chartH - lossH;
      ctx.fillStyle = COLORS.loss;
      ctx.fillRect(lossX, lossY, barW, lossH);

      if (groupW >= 48) {
        ctx.font = "600 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#86efac";
        ctx.fillText(`${Math.round(item.win_pct)}%`, winX + barW / 2, Math.max(10, winY - 7));
        ctx.fillStyle = "#fca5a5";
        ctx.fillText(`${Math.round(item.loss_pct)}%`, lossX + barW / 2, Math.max(10, lossY - 7));
      }

      ctx.save();
      ctx.translate(center, padTop + chartH + 12);
      ctx.rotate(-0.42);
      ctx.font = "600 10.5px sans-serif";
      ctx.fillStyle = COLORS.text;
      ctx.textAlign = "right";
      const shortName = item.name.length > 20 ? `${item.name.slice(0, 19)}…` : item.name;
      ctx.fillText(shortName, 4, 6);
      ctx.restore();

      state.hitRegions.grouped.push({ x: groupX, y: padTop, w: groupW, h: chartH + 60, item });
    });

    ctx.font = "600 11px sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = COLORS.win;
    ctx.fillRect(width - 140, 6, 10, 10);
    ctx.fillStyle = COLORS.text;
    ctx.fillText("Win %", width - 125, 11);
    ctx.fillStyle = COLORS.loss;
    ctx.fillRect(width - 75, 6, 10, 10);
    ctx.fillStyle = COLORS.text;
    ctx.fillText("Loss %", width - 60, 11);
  }

  function renderOpeningsTable() {
    const rows = state.openingsAgg;
    els.tableSummary.textContent = `Showing ${rows.length} openings (min ${state.minGames} games). Click "Board ♟" to explore that opening's positions & continuations.`;

    if (!rows.length) {
      els.tableBody.innerHTML =
        '<tr><td colspan="13" style="text-align:center;color:#94a3b8;padding:24px;">No openings match your current filters.</td></tr>';
      return;
    }

    els.tableBody.innerHTML = rows
      .map((item, idx) => {
        return `
          <tr data-op-idx="${idx}">
            <td class="num">${idx + 1}</td>
            <td><span class="iso-tag">${escapeHtml(item.ecoDisplay)}</span></td>
            <td><strong>${escapeHtml(item.name)}</strong></td>
            <td class="num"><strong>${item.games}</strong></td>
            <td class="num">${item.wins}</td>
            <td class="num">${item.draws}</td>
            <td class="num">${item.losses}</td>
            <td class="num"><span class="pct-badge pct-win">${fmtPct(item.win_pct)}</span></td>
            <td class="num"><span class="pct-badge pct-draw">${fmtPct(item.draw_pct)}</span></td>
            <td class="num"><span class="pct-badge pct-loss">${fmtPct(item.loss_pct)}</span></td>
            <td>
              <div class="micro-bar">
                <div class="seg-w" style="width:${item.win_pct.toFixed(2)}%"></div>
                <div class="seg-d" style="width:${item.draw_pct.toFixed(2)}%"></div>
                <div class="seg-l" style="width:${item.loss_pct.toFixed(2)}%"></div>
              </div>
            </td>
            <td class="num">${item.opp_rating || "—"}</td>
            <td><button type="button" class="btn btn-small op-load-board-btn" data-op-idx="${idx}">Board ♟</button></td>
          </tr>
        `;
      })
      .join("");
  }

  // ---- Background Position Indexer ----
  function startPositionIndexing() {
    const token = ++state.indexJobToken;
    state.indexReady = false;
    state.posIndexWithTurn = new Map();
    state.posIndexAnyTurn = new Map();

    const games = state.raw?.games || [];
    if (!games.length) {
      els.posIndexStatus.textContent = "No rapid games loaded.";
      return;
    }

    let cursor = 0;
    const CHUNK = 180;
    let totalPositions = 0;

    function addEntry(map, key, gameIdx, nextSan) {
      let arr = map.get(key);
      if (!arr) {
        arr = [];
        map.set(key, arr);
      }
      arr.push({ g: gameIdx, next: nextSan });
    }

    function processChunk() {
      if (token !== state.indexJobToken) return;

      const end = Math.min(games.length, cursor + CHUNK);
      for (let gi = cursor; gi < end; gi += 1) {
        const g = games[gi];
        const moveTokens = (g.moves || "").trim().split(/\s+/).filter(Boolean);
        let cur = E.createInitialState();
        const seenTurn = new Set();
        const seenAny = new Set();

        // Index starting position (ply 0) + all reached positions
        const k0t = E.boardKey(cur, true);
        const k0a = E.boardKey(cur, false);
        seenTurn.add(k0t);
        seenAny.add(k0a);
        addEntry(state.posIndexWithTurn, k0t, gi, moveTokens[0] || null);
        addEntry(state.posIndexAnyTurn, k0a, gi, moveTokens[0] || null);
        totalPositions += 1;

        for (let ply = 0; ply < moveTokens.length; ply += 1) {
          const res = E.parseSanAndApply(cur, moveTokens[ply]);
          if (!res) break;
          cur = res.state;
          const nextSan = ply + 1 < moveTokens.length ? moveTokens[ply + 1] : null;
          const kt = E.boardKey(cur, true);
          const ka = E.boardKey(cur, false);
          if (!seenTurn.has(kt)) {
            seenTurn.add(kt);
            addEntry(state.posIndexWithTurn, kt, gi, nextSan);
          }
          if (!seenAny.has(ka)) {
            seenAny.add(ka);
            addEntry(state.posIndexAnyTurn, ka, gi, nextSan);
          }
          totalPositions += 1;
        }
      }

      cursor = end;
      if (cursor < games.length) {
        els.posIndexStatus.textContent = `Indexing ${cursor.toLocaleString()} / ${games.length.toLocaleString()} games for instant board position search…`;
        setTimeout(processChunk, 0);
      } else {
        state.indexReady = true;
        els.posIndexStatus.textContent = `Indexed ${games.length.toLocaleString()} games (${state.posIndexWithTurn.size.toLocaleString()} unique positions) — play moves, edit board, or paste FEN/SAN to search.`;
        if (state.isVisible) {
          searchCurrentBoardPosition();
        }
      }
    }

    setTimeout(processChunk, 20);
  }

  // ---- Interactive Chessboard Rendering & Input ----
  function renderPalette() {
    const pieces = [
      { id: "K", label: "White King" },
      { id: "Q", label: "White Queen" },
      { id: "R", label: "White Rook" },
      { id: "B", label: "White Bishop" },
      { id: "N", label: "White Knight" },
      { id: "P", label: "White Pawn" },
      { id: "k", label: "Black King" },
      { id: "q", label: "Black Queen" },
      { id: "r", label: "Black Rook" },
      { id: "b", label: "Black Bishop" },
      { id: "n", label: "Black Knight" },
      { id: "p", label: "Black Pawn" },
      { id: "ERASE", label: "Eraser" },
    ];

    els.paletteButtons.innerHTML = pieces
      .map((p) => {
        const active = state.editPiece === p.id ? "active" : "";
        const content = p.id === "ERASE" ? "✕" : PIECE_SVGS[p.id];
        return `<button type="button" class="palette-btn ${active}" data-piece="${p.id}" title="${p.label}">${content}</button>`;
      })
      .join("");
  }

  function renderChessboard() {
    const b = state.boardState.board;
    const lastEntry = state.boardHistory.length
      ? state.boardHistory[state.boardHistory.length - 1]
      : null;

    const legalToSet = new Set(state.legalTargets.map((m) => m.to));
    const squaresHtml = [];

    for (let visualIdx = 0; visualIdx < 64; visualIdx += 1) {
      const vr = Math.floor(visualIdx / 8);
      const vc = visualIdx % 8;
      const r = state.boardFlipped ? 7 - vr : vr;
      const c = state.boardFlipped ? 7 - vc : vc;
      const sq = r * 8 + c;

      const isLight = (r + c) % 2 === 0;
      const classes = ["sq", isLight ? "light" : "dark"];
      if (state.selectedSq === sq) classes.push("selected");
      if (lastEntry && (lastEntry.from === sq || lastEntry.to === sq)) {
        classes.push("last-move");
      }

      const piece = b[sq];
      let inner = "";
      if (vc === 0) {
        inner += `<span class="coord-rank">${8 - r}</span>`;
      }
      if (vr === 7) {
        inner += `<span class="coord-file">${E.FILES[c]}</span>`;
      }
      if (piece) {
        inner += PIECE_SVGS[piece] || "";
      }
      if (legalToSet.has(sq)) {
        inner += piece ? '<span class="legal-ring"></span>' : '<span class="legal-dot"></span>';
      }

      squaresHtml.push(`<div class="${classes.join(" ")}" data-sq="${sq}">${inner}</div>`);
    }

    els.chessboard.innerHTML = squaresHtml.join("");
    els.boardTurnSelect.value = state.boardState.turn;
    els.fenInput.value = E.toFen(state.boardState);
    updateMoveLineDisplay();
  }

  function updateMoveLineDisplay() {
    if (!state.boardHistory.length) {
      els.currentMoveLine.textContent =
        state.boardMode === "edit" ? "Custom Board Setup" : "Starting Position";
      return;
    }
    const tokens = [];
    state.boardHistory.forEach((h, idx) => {
      if (idx % 2 === 0) tokens.push(`${Math.floor(idx / 2) + 1}. ${h.san}`);
      else tokens.push(h.san);
    });
    els.currentMoveLine.textContent = tokens.join(" ");
  }

  function clearBoardError() {
    els.boardInputError.classList.add("hidden");
    els.boardInputError.textContent = "";
  }

  function showBoardError(msg) {
    els.boardInputError.textContent = msg;
    els.boardInputError.classList.remove("hidden");
  }

  function onSquareClick(sq) {
    clearBoardError();

    if (state.boardMode === "edit") {
      if (state.editPiece === "ERASE") {
        state.boardState.board[sq] = null;
      } else {
        state.boardState.board[sq] =
          state.boardState.board[sq] === state.editPiece ? null : state.editPiece;
      }
      state.boardHistory = [];
      state.selectedSq = -1;
      state.legalTargets = [];
      renderChessboard();
      searchCurrentBoardPosition();
      return;
    }

    // Play Moves mode
    if (state.selectedSq >= 0) {
      const targetMove = state.legalTargets.find((m) => m.to === sq && (!m.promo || m.promo === "Q"));
      if (targetMove) {
        const allLegal = E.legalMoves(state.boardState);
        const san = E.moveToSan(state.boardState, targetMove, allLegal);
        const nextState = E.applyMove(state.boardState, targetMove);
        state.boardHistory.push({
          prevState: state.boardState,
          san,
          from: targetMove.from,
          to: targetMove.to,
        });
        state.boardState = nextState;
        state.selectedSq = -1;
        state.legalTargets = [];
        renderChessboard();
        searchCurrentBoardPosition();
        return;
      }
    }

    const clickedPiece = state.boardState.board[sq];
    if (clickedPiece && E.pieceColor(clickedPiece) === state.boardState.turn) {
      if (state.selectedSq === sq) {
        state.selectedSq = -1;
        state.legalTargets = [];
      } else {
        state.selectedSq = sq;
        state.legalTargets = E.legalMoves(state.boardState).filter((m) => m.from === sq);
      }
    } else {
      state.selectedSq = -1;
      state.legalTargets = [];
    }
    renderChessboard();
  }

  function applyMoveSequenceFromText(text, maxPlies = 999) {
    clearBoardError();
    const cleaned = String(text || "")
      .replace(/\{[^}]*\}/g, " ")
      .replace(/\d+\.+/g, " ")
      .replace(/1-0|0-1|1\/2-1\/2|\*/g, " ")
      .trim();

    if (!cleaned) {
      state.boardState = E.createInitialState();
      state.boardHistory = [];
      state.selectedSq = -1;
      state.legalTargets = [];
      renderChessboard();
      searchCurrentBoardPosition();
      return;
    }

    const tokens = cleaned.split(/\s+/).slice(0, maxPlies);
    let cur = E.createInitialState();
    const hist = [];

    for (const tok of tokens) {
      const res = E.parseSanAndApply(cur, tok);
      if (!res) {
        showBoardError(`Could not parse legal move "${tok}" at ply ${hist.length + 1}.`);
        return;
      }
      hist.push({
        prevState: cur,
        san: E.moveToSan(cur, res.move),
        from: res.move.from,
        to: res.move.to,
      });
      cur = res.state;
    }

    state.boardMode = "play";
    syncBoardModeUI();
    state.boardState = cur;
    state.boardHistory = hist;
    state.selectedSq = -1;
    state.legalTargets = [];
    renderChessboard();
    searchCurrentBoardPosition();
  }

  function syncBoardModeUI() {
    document.querySelectorAll("#boardModeTabs .tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.bmode === state.boardMode);
    });
    els.piecePalette.classList.toggle("hidden", state.boardMode !== "edit");
    els.btnClearBoard.classList.toggle("hidden", state.boardMode !== "edit");
  }

  function searchCurrentBoardPosition() {
    if (!state.raw) return;

    const games = state.raw.games || [];
    const map = state.matchTurn ? state.posIndexWithTurn : state.posIndexAnyTurn;
    const key = E.boardKey(state.boardState, state.matchTurn);
    const hits = map.get(key) || [];

    const matched = [];
    for (const h of hits) {
      const g = games[h.g];
      if (!g) continue;
      if (state.posTimeClassFilter !== "all" && g.time_class !== state.posTimeClassFilter) continue;
      if (state.posColorFilter !== "all" && g.color !== state.posColorFilter) continue;
      matched.push({ game: g, nextSan: h.next });
    }

    const total = matched.length;
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let ratingSum = 0;
    let ratingCnt = 0;
    const nextMap = new Map();

    for (const { game, nextSan } of matched) {
      if (game.outcome === "win") wins += 1;
      else if (game.outcome === "loss") losses += 1;
      else draws += 1;

      if (game.opp_rating) {
        ratingSum += game.opp_rating;
        ratingCnt += 1;
      }

      if (nextSan) {
        let nm = nextMap.get(nextSan);
        if (!nm) {
          nm = { san: nextSan, games: 0, wins: 0, draws: 0, losses: 0 };
          nextMap.set(nextSan, nm);
        }
        nm.games += 1;
        if (game.outcome === "win") nm.wins += 1;
        else if (game.outcome === "loss") nm.losses += 1;
        else nm.draws += 1;
      }
    }

    els.posGamesCount.textContent = total.toLocaleString();
    els.posWinPct.textContent = fmtPct(total ? (wins / total) * 100 : 0);
    els.posDrawPct.textContent = fmtPct(total ? (draws / total) * 100 : 0);
    els.posLossPct.textContent = fmtPct(total ? (losses / total) * 100 : 0);
    els.posAvgRating.textContent = ratingCnt ? Math.round(ratingSum / ratingCnt) : "—";

    const nextMoves = Array.from(nextMap.values()).sort((a, b) => b.games - a.games);
    if (!nextMoves.length) {
      els.nextMovesBody.innerHTML =
        '<tr><td colspan="5" style="text-align:center;color:#94a3b8;padding:16px;">No recorded next moves from this position.</td></tr>';
    } else {
      els.nextMovesBody.innerHTML = nextMoves
        .slice(0, 25)
        .map((m) => {
          const wp = (m.wins / m.games) * 100;
          const dp = (m.draws / m.games) * 100;
          const lp = (m.losses / m.games) * 100;
          return `
            <tr data-next-san="${escapeHtml(m.san)}" title="Click to play ${escapeHtml(m.san)} on the board">
              <td><span class="move-pill">${escapeHtml(m.san)}</span></td>
              <td class="num"><strong>${m.games}</strong></td>
              <td class="num"><span class="pct-badge pct-win">${fmtPct(wp)}</span></td>
              <td class="num"><span class="pct-badge pct-loss">${fmtPct(lp)}</span></td>
              <td>
                <div class="micro-bar" style="width:110px">
                  <div class="seg-w" style="width:${wp.toFixed(2)}%"></div>
                  <div class="seg-d" style="width:${dp.toFixed(2)}%"></div>
                  <div class="seg-l" style="width:${lp.toFixed(2)}%"></div>
                </div>
              </td>
            </tr>
          `;
        })
        .join("");
    }

    els.posGamesHeading.textContent = `Games Reaching This Position (${total.toLocaleString()})`;
    if (!matched.length) {
      els.posGamesBody.innerHTML =
        '<tr><td colspan="7" style="text-align:center;color:#94a3b8;padding:16px;">No games reached this exact board position.</td></tr>';
    } else {
      const countries = state.raw.countries || {};
      els.posGamesBody.innerHTML = matched
        .slice(0, 60)
        .map(({ game }) => {
          const badge =
            game.outcome === "win" ? "pct-win" : game.outcome === "loss" ? "pct-loss" : "pct-draw";
          const cMeta = countries[game.country_code] || { flag: "🌐", name: game.country_code };
          const modeLabel = game.time_class === "bullet" ? "⚡ Bullet" : "⏱ Rapid";
          return `
            <tr>
              <td>${escapeHtml(formatDate(game.end_time))}</td>
              <td><span class="iso-tag">${modeLabel}</span></td>
              <td>${game.color === "white" ? "⬜ W" : "⬛ B"}</td>
              <td><span class="pct-badge ${badge}">${game.outcome.toUpperCase()}</span></td>
              <td>${escapeHtml(game.opening_name || "—")}</td>
              <td>${escapeHtml(cMeta.flag)} ${escapeHtml(game.opp_username)} (${game.opp_rating || "?"})</td>
              <td>${game.url ? `<a class="game-link" href="${escapeHtml(game.url)}" target="_blank" rel="noopener">View ↗</a>` : "—"}</td>
            </tr>
          `;
        })
        .join("");
    }
  }

  function showTooltip(e, item) {
    els.tooltip.innerHTML = `
      <div class="tt-title">${escapeHtml(item.name)}</div>
      <div class="tt-row"><span>ECO</span><strong>${escapeHtml(item.ecoDisplay)}</strong></div>
      <div class="tt-row"><span>Total Games</span><strong>${item.games}</strong></div>
      <div class="tt-row"><span style="color:#4ade80">Win %</span><strong>${fmtPct(item.win_pct)} (${item.wins})</strong></div>
      <div class="tt-row"><span style="color:#facc15">Draw %</span><strong>${fmtPct(item.draw_pct)} (${item.draws})</strong></div>
      <div class="tt-row"><span style="color:#f87171">Loss %</span><strong>${fmtPct(item.loss_pct)} (${item.losses})</strong></div>
      <div class="tt-row"><span>Avg Opp Rating</span><strong>${item.opp_rating || "—"}</strong></div>
    `;
    els.tooltip.classList.remove("hidden");
    const pad = 14;
    let left = e.clientX + pad;
    let top = e.clientY + pad;
    const rect = els.tooltip.getBoundingClientRect();
    if (left + rect.width > window.innerWidth - 10) left = e.clientX - rect.width - pad;
    if (top + rect.height > window.innerHeight - 10) top = e.clientY - rect.height - pad;
    els.tooltip.style.left = `${left}px`;
    els.tooltip.style.top = `${top}px`;
  }

  function attachChartEvents(canvas, regionKey) {
    canvas.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const hit = state.hitRegions[regionKey].find(
        (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
      );
      if (hit) showTooltip(e, hit.item);
      else els.tooltip.classList.add("hidden");
    });

    canvas.addEventListener("mouseleave", () => els.tooltip.classList.add("hidden"));

    canvas.addEventListener("click", (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const hit = state.hitRegions[regionKey].find(
        (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
      );
      if (hit && hit.item.sampleMoves) {
        loadOpeningIntoBoard(hit.item);
      }
    });
  }

  function loadOpeningIntoBoard(item) {
    const sampleLine = (item.sampleMoves || "").split(/\s+/).slice(0, 8).join(" ");
    if (sampleLine) {
      els.movesInput.value = sampleLine;
      applyMoveSequenceFromText(sampleLine, 8);
      els.boardExplorerSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function exportOpeningsCsv() {
    if (!state.openingsAgg.length) return;
    const headers = [
      "Rank", "ECO", "Opening", "Games", "Wins", "Draws", "Losses",
      "Win_Pct", "Draw_Pct", "Loss_Pct", "Avg_Opp_Rating",
    ];
    const lines = [headers.join(",")];
    state.openingsAgg.forEach((o, idx) => {
      const safeName = `"${String(o.name).replace(/"/g, '""')}"`;
      lines.push(
        [
          idx + 1, o.ecoDisplay, safeName, o.games, o.wins, o.draws, o.losses,
          o.win_pct.toFixed(2), o.draw_pct.toFixed(2), o.loss_pct.toFixed(2), o.opp_rating,
        ].join(",")
      );
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${state.raw?.username || "chess"}_rapid_openings.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function bindEvents() {
    els.searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      recomputeOpenings();
    });
    els.groupSelect.addEventListener("change", (e) => {
      state.groupBy = e.target.value;
      recomputeOpenings();
    });
    els.sortSelect.addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      recomputeOpenings();
    });
    els.minGamesInput.addEventListener("input", (e) => {
      const v = Math.max(1, parseInt(e.target.value || "1", 10));
      state.minGames = v;
      document.querySelectorAll("#opMinGamesPresets .pill").forEach((p) => {
        p.classList.toggle("active", Number(p.dataset.min) === v);
      });
      recomputeOpenings();
    });
    els.minGamesPresets.addEventListener("click", (e) => {
      const btn = e.target.closest(".pill");
      if (!btn) return;
      const v = Number(btn.dataset.min);
      state.minGames = v;
      els.minGamesInput.value = v;
      document.querySelectorAll("#opMinGamesPresets .pill").forEach((p) => {
        p.classList.toggle("active", p === btn);
      });
      recomputeOpenings();
    });
    els.timeClassFilter.addEventListener("change", (e) => {
      state.timeClassFilter = e.target.value;
      recomputeOpenings();
    });
    els.colorFilter.addEventListener("change", (e) => {
      state.colorFilter = e.target.value;
      recomputeOpenings();
    });
    els.ratedFilter.addEventListener("change", (e) => {
      state.ratedFilter = e.target.value;
      recomputeOpenings();
    });
    els.dateFilter.addEventListener("change", (e) => {
      state.dateDays = e.target.value;
      recomputeOpenings();
    });
    els.topNSelect.addEventListener("change", (e) => {
      state.topN = e.target.value;
      recomputeOpenings();
    });
    els.chartModes.addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      state.chartMode = btn.dataset.mode;
      document.querySelectorAll("#opChartModes .tab-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      renderOpeningMainChart();
    });
    els.exportCsvBtn.addEventListener("click", exportOpeningsCsv);

    // Table sorting and Board Explore button
    els.tableBody.addEventListener("click", (e) => {
      const btn = e.target.closest(".op-load-board-btn");
      const tr = e.target.closest("tr[data-op-idx]");
      if (btn) {
        const item = state.openingsAgg[Number(btn.dataset.opIdx)];
        if (item) loadOpeningIntoBoard(item);
        return;
      }
      if (tr) {
        const item = state.openingsAgg[Number(tr.dataset.opIdx)];
        if (item) loadOpeningIntoBoard(item);
      }
    });

    els.table.querySelectorAll("th.sortable").forEach((th) => {
      th.addEventListener("click", () => {
        const key = th.dataset.sort;
        const pairs = {
          eco: ["eco_asc", "name_asc"],
          name: ["name_asc", "name_desc"],
          games: ["games_desc", "games_asc"],
          wins: ["wins_desc", "games_desc"],
          draws: ["draws_desc", "games_desc"],
          losses: ["losses_desc", "games_desc"],
          win_pct: ["win_pct_desc", "win_pct_asc"],
          draw_pct: ["draw_pct_desc", "win_pct_desc"],
          loss_pct: ["loss_pct_desc", "loss_pct_asc"],
          opp_rating: ["opp_rating_desc", "games_desc"],
        };
        const pair = pairs[key] || ["games_desc", "games_asc"];
        state.sortBy = state.sortBy === pair[0] ? pair[1] : pair[0];
        const opt = Array.from(els.sortSelect.options).find((o) => o.value === state.sortBy);
        if (opt) els.sortSelect.value = state.sortBy;
        els.table.querySelectorAll("th.sortable").forEach((h) => h.classList.remove("sort-active"));
        th.classList.add("sort-active");
        recomputeOpenings();
      });
    });

    attachChartEvents(els.mainBarCanvas, "main");
    attachChartEvents(els.groupedBarCanvas, "grouped");

    // Board controls
    els.boardModeTabs.addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      state.boardMode = btn.dataset.bmode;
      state.selectedSq = -1;
      state.legalTargets = [];
      syncBoardModeUI();
      renderChessboard();
    });

    els.paletteButtons.addEventListener("click", (e) => {
      const btn = e.target.closest(".palette-btn");
      if (!btn) return;
      state.editPiece = btn.dataset.piece;
      renderPalette();
    });

    els.chessboard.addEventListener("click", (e) => {
      const sqEl = e.target.closest(".sq[data-sq]");
      if (!sqEl) return;
      onSquareClick(Number(sqEl.dataset.sq));
    });

    els.btnUndoMove.addEventListener("click", () => {
      clearBoardError();
      if (!state.boardHistory.length) return;
      const last = state.boardHistory.pop();
      state.boardState = last.prevState;
      state.selectedSq = -1;
      state.legalTargets = [];
      renderChessboard();
      searchCurrentBoardPosition();
    });

    els.btnFlipBoard.addEventListener("click", () => {
      state.boardFlipped = !state.boardFlipped;
      renderChessboard();
    });

    els.btnResetBoard.addEventListener("click", () => {
      clearBoardError();
      state.boardState = E.createInitialState();
      state.boardHistory = [];
      state.selectedSq = -1;
      state.legalTargets = [];
      renderChessboard();
      searchCurrentBoardPosition();
    });

    els.btnClearBoard.addEventListener("click", () => {
      clearBoardError();
      state.boardState = E.fromFen("8/8/8/8/8/8/8/8 w - - 0 1");
      state.boardHistory = [];
      state.selectedSq = -1;
      state.legalTargets = [];
      renderChessboard();
      searchCurrentBoardPosition();
    });

    els.boardTurnSelect.addEventListener("change", (e) => {
      state.boardState.turn = e.target.value;
      state.selectedSq = -1;
      state.legalTargets = [];
      renderChessboard();
      searchCurrentBoardPosition();
    });

    els.btnLoadFen.addEventListener("click", () => {
      clearBoardError();
      try {
        const parsed = E.fromFen(els.fenInput.value);
        state.boardState = parsed;
        state.boardHistory = [];
        state.selectedSq = -1;
        state.legalTargets = [];
        renderChessboard();
        searchCurrentBoardPosition();
      } catch (err) {
        showBoardError(`Invalid FEN: ${err.message}`);
      }
    });

    els.btnCopyFen.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(els.fenInput.value);
        els.btnCopyFen.textContent = "Copied!";
        setTimeout(() => {
          els.btnCopyFen.textContent = "Copy";
        }, 1200);
      } catch (_) {
        els.fenInput.select();
      }
    });

    els.btnLoadMoves.addEventListener("click", () => {
      applyMoveSequenceFromText(els.movesInput.value);
    });

    els.movesInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        applyMoveSequenceFromText(els.movesInput.value);
      }
    });

    els.posMatchTurnCheck.addEventListener("change", (e) => {
      state.matchTurn = e.target.checked;
      searchCurrentBoardPosition();
    });

    els.posTimeClassFilter.addEventListener("change", (e) => {
      state.posTimeClassFilter = e.target.value;
      searchCurrentBoardPosition();
    });

    els.posColorFilter.addEventListener("change", (e) => {
      state.posColorFilter = e.target.value;
      searchCurrentBoardPosition();
    });

    els.btnSearchPosition.addEventListener("click", searchCurrentBoardPosition);

    // Click next move in Explorer table to play it onto board
    els.nextMovesBody.addEventListener("click", (e) => {
      const tr = e.target.closest("tr[data-next-san]");
      if (!tr) return;
      const san = tr.dataset.nextSan;
      const res = E.parseSanAndApply(state.boardState, san);
      if (res) {
        state.boardMode = "play";
        syncBoardModeUI();
        state.boardHistory.push({
          prevState: state.boardState,
          san: E.moveToSan(state.boardState, res.move),
          from: res.move.from,
          to: res.move.to,
        });
        state.boardState = res.state;
        state.selectedSq = -1;
        state.legalTargets = [];
        renderChessboard();
        searchCurrentBoardPosition();
      }
    });

    window.addEventListener("resize", () => {
      if (state.isVisible) renderAllCharts();
    });
  }

  function init() {
    renderPalette();
    renderChessboard();
    bindEvents();
  }

  init();

  return {
    setData,
    setVisible,
  };
})();
