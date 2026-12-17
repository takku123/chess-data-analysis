(() => {
  "use strict";

  const state = {
    raw: null,
    filteredGames: [],
    countriesAgg: [],
    displayedCountries: [],
    selectedCountryCode: null,
    mainChartMode: "stacked_pct", // stacked_pct | loss_pct | win_pct | games_count
    sortBy: "loss_pct_desc",
    minGames: 5,
    timeClassFilter: "all",
    colorFilter: "all",
    ratedFilter: "all",
    dateDays: "all",
    topN: "25",
    search: "",
    hitRegions: {
      main: [],
      grouped: [],
      breakdown: [],
    },
  };

  const els = {
    playerSubtitle: document.getElementById("playerSubtitle"),
    usernameInput: document.getElementById("usernameInput"),
    refreshForm: document.getElementById("refreshForm"),
    refreshBtn: document.getElementById("refreshBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    statusBanner: document.getElementById("statusBanner"),

    kpiTotalGames: document.getElementById("kpiTotalGames"),
    kpiCountriesCount: document.getElementById("kpiCountriesCount"),
    kpiWinPct: document.getElementById("kpiWinPct"),
    kpiWinCount: document.getElementById("kpiWinCount"),
    kpiLossPct: document.getElementById("kpiLossPct"),
    kpiLossCount: document.getElementById("kpiLossCount"),
    kpiWorstCountry: document.getElementById("kpiWorstCountry"),
    kpiWorstSub: document.getElementById("kpiWorstSub"),
    kpiBestCountry: document.getElementById("kpiBestCountry"),
    kpiBestSub: document.getElementById("kpiBestSub"),

    sortSelect: document.getElementById("sortSelect"),
    minGamesInput: document.getElementById("minGamesInput"),
    minGamesPresets: document.getElementById("minGamesPresets"),
    timeClassFilter: document.getElementById("timeClassFilter"),
    colorFilter: document.getElementById("colorFilter"),
    ratedFilter: document.getElementById("ratedFilter"),
    dateFilter: document.getElementById("dateFilter"),
    topNSelect: document.getElementById("topNSelect"),
    searchInput: document.getElementById("searchInput"),

    mainChartModes: document.getElementById("mainChartModes"),
    mainChartLegend: document.getElementById("mainChartLegend"),
    mainChartSubtitle: document.getElementById("mainChartSubtitle"),
    mainBarCanvas: document.getElementById("mainBarCanvas"),
    groupedBarCanvas: document.getElementById("groupedBarCanvas"),
    breakdownBarCanvas: document.getElementById("breakdownBarCanvas"),
    breakdownTitle: document.getElementById("breakdownTitle"),
    breakdownSubtitle: document.getElementById("breakdownSubtitle"),
    clearCountryFocusBtn: document.getElementById("clearCountryFocusBtn"),

    countryDetailPanel: document.getElementById("countryDetailPanel"),
    detailHeading: document.getElementById("detailHeading"),
    detailSubheading: document.getElementById("detailSubheading"),
    detailStatsRow: document.getElementById("detailStatsRow"),
    detailCountryNameSpan: document.getElementById("detailCountryNameSpan"),
    detailGamesBody: document.getElementById("detailGamesBody"),
    closeDetailBtn: document.getElementById("closeDetailBtn"),

    countryTable: document.getElementById("countryTable"),
    countryTableBody: document.getElementById("countryTableBody"),
    tableSummaryText: document.getElementById("tableSummaryText"),
    tooltip: document.getElementById("chartTooltip"),
  };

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

  function showStatus(msg, type = "info") {
    els.statusBanner.textContent = msg;
    els.statusBanner.className = `status-banner ${type}`;
  }

  function hideStatus() {
    els.statusBanner.className = "status-banner hidden";
  }

  function fmtPct(val) {
    return `${val.toFixed(1)}%`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDate(unixSec) {
    if (!unixSec) return "—";
    const d = new Date(unixSec * 1000);
    return d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  async function init() {
    bindEvents();

    // Prefer fresh /api/data when served by server.py; fallback to window.__CHESS_DATA__
    if (window.location.protocol.startsWith("http")) {
      try {
        const res = await fetch("/api/data", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          setData(json);
          return;
        }
      } catch (_) {
        // Fallback below
      }
    }

    if (window.__CHESS_DATA__) {
      setData(window.__CHESS_DATA__);
    } else {
      showStatus(
        "No dataset found yet. Run Launch Dashboard.bat or python fetch_data.py first.",
        "error"
      );
    }
  }

  function setData(data) {
    state.raw = data;
    state.selectedCountryCode = null;
    els.usernameInput.value = data.username || "shivendra02467";

    const updated = data.generated_at
      ? new Date(data.generated_at).toLocaleString()
      : "Unknown";
    const myCountry = data.player_country
      ? `${data.player_country.flag || ""} ${data.player_country.name}`
      : "";
    const gamesList = data.games || [];
    const rapidCnt = gamesList.filter((g) => g.time_class === "rapid").length;
    const bulletCnt = gamesList.filter((g) => g.time_class === "bullet").length;
    els.playerSubtitle.textContent = `Player: ${data.username} ${myCountry ? "• " + myCountry : ""} • ${rapidCnt.toLocaleString()} rapid & ${bulletCnt.toLocaleString()} bullet games • Updated ${updated}`;

    recomputeAndRender();
    if (window.OpeningsModule) {
      window.OpeningsModule.setData(data);
    }
  }

  function filterGames() {
    const games = state.raw?.games || [];
    const nowSec = Math.floor(Date.now() / 1000);
    const minEndTime =
      state.dateDays === "all" ? 0 : nowSec - Number(state.dateDays) * 86400;

    return games.filter((g) => {
      if (state.timeClassFilter !== "all" && g.time_class !== state.timeClassFilter) return false;
      if (state.colorFilter !== "all" && g.color !== state.colorFilter) return false;
      if (state.ratedFilter === "rated" && !g.rated) return false;
      if (state.ratedFilter === "unrated" && g.rated) return false;
      if (minEndTime && (g.end_time || 0) < minEndTime) return false;
      return true;
    });
  }

  function aggregateByCountry(games) {
    const countryMeta = state.raw?.countries || {};
    const map = new Map();

    for (const g of games) {
      const code = g.country_code || "XX";
      let entry = map.get(code);
      if (!entry) {
        const meta = countryMeta[code] || { code, name: code, flag: "🌐" };
        entry = {
          code,
          name: meta.name || code,
          flag: meta.flag || "🌐",
          games: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          oppRatingSum: 0,
          oppRatingCount: 0,
          whiteGames: 0,
          whiteWins: 0,
          blackGames: 0,
          blackWins: 0,
        };
        map.set(code, entry);
      }

      entry.games += 1;
      if (g.outcome === "win") entry.wins += 1;
      else if (g.outcome === "loss") entry.losses += 1;
      else entry.draws += 1;

      if (g.opp_rating) {
        entry.oppRatingSum += g.opp_rating;
        entry.oppRatingCount += 1;
      }
      if (g.color === "white") {
        entry.whiteGames += 1;
        if (g.outcome === "win") entry.whiteWins += 1;
      } else {
        entry.blackGames += 1;
        if (g.outcome === "win") entry.blackWins += 1;
      }
    }

    const searchQ = state.search.trim().toLowerCase();
    const list = [];

    for (const item of map.values()) {
      item.win_pct = item.games ? (item.wins / item.games) * 100 : 0;
      item.draw_pct = item.games ? (item.draws / item.games) * 100 : 0;
      item.loss_pct = item.games ? (item.losses / item.games) * 100 : 0;
      item.net = item.wins - item.losses;
      item.opp_rating = item.oppRatingCount
        ? Math.round(item.oppRatingSum / item.oppRatingCount)
        : 0;

      if (item.games < state.minGames) continue;
      if (
        searchQ &&
        !item.name.toLowerCase().includes(searchQ) &&
        !item.code.toLowerCase().includes(searchQ)
      ) {
        continue;
      }
      list.push(item);
    }

    sortCountryList(list, state.sortBy);
    return list;
  }

  function sortCountryList(list, sortKey) {
    list.sort((a, b) => {
      switch (sortKey) {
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
        case "games_desc":
          return b.games - a.games || b.loss_pct - a.loss_pct;
        case "games_asc":
          return a.games - b.games;
        case "wins_desc":
          return b.wins - a.wins;
        case "losses_desc":
          return b.losses - a.losses;
        case "draws_desc":
          return b.draws - a.draws;
        case "net_asc":
          return a.net - b.net || b.games - a.games;
        case "net_desc":
          return b.net - a.net || b.games - a.games;
        case "opp_rating_desc":
          return b.opp_rating - a.opp_rating || b.games - a.games;
        case "name_asc":
          return a.name.localeCompare(b.name);
        case "name_desc":
          return b.name.localeCompare(a.name);
        default:
          return b.loss_pct - a.loss_pct;
      }
    });
  }

  function recomputeAndRender() {
    if (!state.raw) return;

    state.filteredGames = filterGames();
    state.countriesAgg = aggregateByCountry(state.filteredGames);

    const limit = state.topN === "all" ? state.countriesAgg.length : Number(state.topN);
    state.displayedCountries = state.countriesAgg.slice(0, limit);

    renderKpis();
    renderMainBarChart();
    renderGroupedBarChart();
    renderBreakdownChart();
    renderTable();
    if (state.selectedCountryCode) {
      const stillExists = state.filteredGames.some(
        (g) => g.country_code === state.selectedCountryCode
      );
      if (stillExists) {
        renderCountryDetail(state.selectedCountryCode);
      } else {
        closeDetailPanel();
      }
    }
  }

  function renderKpis() {
    const games = state.filteredGames;
    const total = games.length;
    let wins = 0;
    let draws = 0;
    let losses = 0;
    const uniqueCountries = new Set();

    for (const g of games) {
      uniqueCountries.add(g.country_code);
      if (g.outcome === "win") wins += 1;
      else if (g.outcome === "loss") losses += 1;
      else draws += 1;
    }

    const winPct = total ? (wins / total) * 100 : 0;
    const lossPct = total ? (losses / total) * 100 : 0;

    els.kpiTotalGames.textContent = total.toLocaleString();
    els.kpiCountriesCount.textContent = `${uniqueCountries.size} total countries • ${state.countriesAgg.length} match ≥${state.minGames} games`;

    els.kpiWinPct.textContent = fmtPct(winPct);
    els.kpiWinCount.textContent = `${wins.toLocaleString()} wins • ${draws.toLocaleString()} draws`;

    els.kpiLossPct.textContent = fmtPct(lossPct);
    els.kpiLossCount.textContent = `${losses.toLocaleString()} losses`;

    if (state.countriesAgg.length > 0) {
      const worst = [...state.countriesAgg].sort(
        (a, b) => b.loss_pct - a.loss_pct || b.games - a.games
      )[0];
      const best = [...state.countriesAgg].sort(
        (a, b) => b.win_pct - a.win_pct || b.games - a.games
      )[0];

      els.kpiWorstCountry.textContent = `${worst.flag} ${worst.name}`;
      els.kpiWorstSub.textContent = `${fmtPct(worst.loss_pct)} loss rate (${worst.losses}L / ${worst.games}G)`;

      els.kpiBestCountry.textContent = `${best.flag} ${best.name}`;
      els.kpiBestSub.textContent = `${fmtPct(best.win_pct)} win rate (${best.wins}W / ${best.games}G)`;
    } else {
      els.kpiWorstCountry.textContent = "No match";
      els.kpiWorstSub.textContent = "Try lowering Min Games filter";
      els.kpiBestCountry.textContent = "No match";
      els.kpiBestSub.textContent = "Try lowering Min Games filter";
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

  function renderMainBarChart() {
    const canvas = els.mainBarCanvas;
    const container = canvas.parentElement;
    const width = Math.max(520, container.clientWidth - 20);
    const items = state.displayedCountries;

    state.hitRegions.main = [];

    if (!items.length) {
      const ctx = setupHiDPICanvas(canvas, width, 200);
      ctx.fillStyle = COLORS.muted;
      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("No countries match your current filters. Try lowering Min Games.", width / 2, 100);
      return;
    }

    const rowHeight = 34;
    const padTop = 18;
    const padBottom = 28;
    const padLeft = 205;
    const padRight = 135;
    const height = padTop + items.length * rowHeight + padBottom;
    const chartW = Math.max(180, width - padLeft - padRight);

    const ctx = setupHiDPICanvas(canvas, width, height);

    const mode = state.mainChartMode;
    const maxGames = Math.max(...items.map((d) => d.games), 1);

    // Legend visibility
    if (mode === "stacked_pct") {
      els.mainChartLegend.classList.remove("hidden");
    } else {
      els.mainChartLegend.classList.add("hidden");
    }

    // Vertical grid lines
    const ticks = mode === "games_count" ? 5 : 5;
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i <= ticks; i += 1) {
      const frac = i / ticks;
      const x = padLeft + frac * chartW;
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, padTop - 4);
      ctx.lineTo(x, height - padBottom + 4);
      ctx.stroke();

      const label =
        mode === "games_count"
          ? Math.round(frac * maxGames).toString()
          : `${Math.round(frac * 100)}%`;
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(label, x, height - 10);
    }

    items.forEach((item, idx) => {
      const y = padTop + idx * rowHeight;
      const barH = 22;
      const barY = y + (rowHeight - barH) / 2;

      // Selected row highlight
      if (state.selectedCountryCode === item.code) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
        ctx.fillRect(4, y + 1, width - 8, rowHeight - 2);
      }

      // Country label on left
      ctx.fillStyle = COLORS.text;
      ctx.font = "600 12.5px sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const labelText = `${item.flag} ${item.name}`;
      const truncated =
        labelText.length > 24 ? `${labelText.slice(0, 23)}…` : labelText;
      ctx.fillText(truncated, padLeft - 12, barY + barH / 2);

      // Bar background track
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

        // Inline percentage text if segment wide enough
        ctx.font = "700 11px sans-serif";
        ctx.textAlign = "center";
        if (wW >= 36) {
          ctx.fillStyle = "#06150c";
          ctx.fillText(`${item.win_pct.toFixed(0)}%`, padLeft + wW / 2, barY + barH / 2);
        }
        if (lW >= 36) {
          ctx.fillStyle = "#1d0606";
          ctx.fillText(`${item.loss_pct.toFixed(0)}%`, padLeft + wW + dW + lW / 2, barY + barH / 2);
        }
      } else if (mode === "loss_pct") {
        const w = (item.loss_pct / 100) * chartW;
        ctx.fillStyle = COLORS.loss;
        ctx.fillRect(padLeft, barY, w, barH);
      } else if (mode === "win_pct") {
        const w = (item.win_pct / 100) * chartW;
        ctx.fillStyle = COLORS.win;
        ctx.fillRect(padLeft, barY, w, barH);
      } else if (mode === "games_count") {
        const w = (item.games / maxGames) * chartW;
        ctx.fillStyle = COLORS.accent;
        ctx.fillRect(padLeft, barY, w, barH);
      }

      // Summary label on right
      ctx.fillStyle = COLORS.text;
      ctx.font = "600 11.5px sans-serif";
      ctx.textAlign = "left";
      let rightLabel = "";
      if (mode === "stacked_pct") {
        rightLabel = `${item.loss_pct.toFixed(1)}% L  (${item.wins}-${item.draws}-${item.losses})`;
      } else if (mode === "loss_pct") {
        rightLabel = `${item.loss_pct.toFixed(1)}% (${item.losses}/${item.games})`;
      } else if (mode === "win_pct") {
        rightLabel = `${item.win_pct.toFixed(1)}% (${item.wins}/${item.games})`;
      } else {
        rightLabel = `${item.games} games (${item.win_pct.toFixed(0)}% W)`;
      }
      ctx.fillText(rightLabel, padLeft + chartW + 10, barY + barH / 2);

      state.hitRegions.main.push({
        x: 0,
        y,
        w: width,
        h: rowHeight,
        item,
      });
    });
  }

  function renderGroupedBarChart() {
    const canvas = els.groupedBarCanvas;
    const container = canvas.parentElement;
    const width = Math.max(360, container.clientWidth - 18);
    const height = Math.max(280, container.clientHeight - 18);
    const items = state.displayedCountries.slice(0, 12);

    state.hitRegions.grouped = [];
    const ctx = setupHiDPICanvas(canvas, width, height);

    if (!items.length) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = "13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("No countries to compare.", width / 2, height / 2);
      return;
    }

    const padTop = 26;
    const padBottom = 68;
    const padLeft = 44;
    const padRight = 16;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    // Horizontal grid lines (0% - 100%)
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
    const barW = Math.max(6, Math.min(20, (groupW - 10) / 2));

    items.forEach((item, idx) => {
      const groupX = padLeft + idx * groupW;
      const center = groupX + groupW / 2;

      // Win % bar
      const winH = (item.win_pct / 100) * chartH;
      const winX = center - barW - 1.5;
      const winY = padTop + chartH - winH;
      ctx.fillStyle = COLORS.win;
      ctx.fillRect(winX, winY, barW, winH);

      // Loss % bar
      const lossH = (item.loss_pct / 100) * chartH;
      const lossX = center + 1.5;
      const lossY = padTop + chartH - lossH;
      ctx.fillStyle = COLORS.loss;
      ctx.fillRect(lossX, lossY, barW, lossH);

      // Top values on hover/wide bars
      if (groupW >= 42) {
        ctx.font = "600 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#86efac";
        ctx.fillText(`${Math.round(item.win_pct)}`, winX + barW / 2, Math.max(10, winY - 7));
        ctx.fillStyle = "#fca5a5";
        ctx.fillText(`${Math.round(item.loss_pct)}`, lossX + barW / 2, Math.max(10, lossY - 7));
      }

      // Country code + flag on X-axis
      ctx.save();
      ctx.translate(center, padTop + chartH + 14);
      ctx.rotate(-0.45);
      ctx.font = "600 11px sans-serif";
      ctx.fillStyle = COLORS.text;
      ctx.textAlign = "right";
      ctx.fillText(`${item.flag} ${item.code}`, 6, 6);
      ctx.restore();

      state.hitRegions.grouped.push({
        x: groupX,
        y: padTop,
        w: groupW,
        h: chartH + 40,
        item,
      });
    });

    // Mini legend top-right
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

  function renderBreakdownChart() {
    const canvas = els.breakdownBarCanvas;
    const container = canvas.parentElement;
    const width = Math.max(360, container.clientWidth - 18);
    const height = Math.max(280, container.clientHeight - 18);
    state.hitRegions.breakdown = [];

    const ctx = setupHiDPICanvas(canvas, width, height);

    let scopeGames = state.filteredGames;
    if (state.selectedCountryCode) {
      const meta = state.raw?.countries?.[state.selectedCountryCode];
      const cname = meta ? `${meta.flag} ${meta.name}` : state.selectedCountryCode;
      scopeGames = scopeGames.filter((g) => g.country_code === state.selectedCountryCode);
      els.breakdownTitle.textContent = `Color & Loss Breakdown: ${cname}`;
      els.breakdownSubtitle.textContent = `${scopeGames.length} filtered games vs ${cname}`;
      els.clearCountryFocusBtn.classList.remove("hidden");
    } else {
      els.breakdownTitle.textContent = "Performance by Color & Game Ending";
      els.breakdownSubtitle.textContent =
        "Overall filtered games (click any country bar/row to focus)";
      els.clearCountryFocusBtn.classList.add("hidden");
    }

    if (!scopeGames.length) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = "13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("No games in current filter.", width / 2, height / 2);
      return;
    }

    const whiteGames = scopeGames.filter((g) => g.color === "white");
    const blackGames = scopeGames.filter((g) => g.color === "black");
    const whiteWinPct = whiteGames.length
      ? (whiteGames.filter((g) => g.outcome === "win").length / whiteGames.length) * 100
      : 0;
    const blackWinPct = blackGames.length
      ? (blackGames.filter((g) => g.outcome === "win").length / blackGames.length) * 100
      : 0;

    const losses = scopeGames.filter((g) => g.outcome === "loss");
    const countReason = (reason) => losses.filter((g) => g.my_result === reason).length;
    const checkmated = countReason("checkmated");
    const resigned = countReason("resigned");
    const timeout = countReason("timeout");
    const otherLoss = Math.max(0, losses.length - checkmated - resigned - timeout);

    const bars = [
      {
        label: `Win % as White (${whiteGames.length}G)`,
        pct: whiteWinPct,
        color: "#38bdf8",
        sub: `${whiteWinPct.toFixed(1)}%`,
      },
      {
        label: `Win % as Black (${blackGames.length}G)`,
        pct: blackWinPct,
        color: "#818cf8",
        sub: `${blackWinPct.toFixed(1)}%`,
      },
      {
        label: `Lost by Checkmate (${checkmated})`,
        pct: losses.length ? (checkmated / losses.length) * 100 : 0,
        color: "#ef4444",
        sub: `${losses.length ? ((checkmated / losses.length) * 100).toFixed(1) : "0.0"}% of losses`,
      },
      {
        label: `Lost by Resignation (${resigned})`,
        pct: losses.length ? (resigned / losses.length) * 100 : 0,
        color: "#f97316",
        sub: `${losses.length ? ((resigned / losses.length) * 100).toFixed(1) : "0.0"}% of losses`,
      },
      {
        label: `Lost on Time (${timeout})`,
        pct: losses.length ? (timeout / losses.length) * 100 : 0,
        color: "#eab308",
        sub: `${losses.length ? ((timeout / losses.length) * 100).toFixed(1) : "0.0"}% of losses`,
      },
      {
        label: `Other Losses (${otherLoss})`,
        pct: losses.length ? (otherLoss / losses.length) * 100 : 0,
        color: "#94a3b8",
        sub: `${losses.length ? ((otherLoss / losses.length) * 100).toFixed(1) : "0.0"}% of losses`,
      },
    ];

    const padTop = 18;
    const padBottom = 18;
    const padLeft = 185;
    const padRight = 105;
    const chartW = Math.max(120, width - padLeft - padRight);
    const rowH = (height - padTop - padBottom) / bars.length;

    bars.forEach((b, i) => {
      const y = padTop + i * rowH;
      const barH = Math.min(24, rowH - 12);
      const barY = y + (rowH - barH) / 2;

      ctx.font = "600 12px sans-serif";
      ctx.fillStyle = COLORS.text;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(b.label, padLeft - 10, barY + barH / 2);

      ctx.fillStyle = COLORS.barBg;
      ctx.fillRect(padLeft, barY, chartW, barH);

      const fillW = (Math.min(100, b.pct) / 100) * chartW;
      ctx.fillStyle = b.color;
      ctx.fillRect(padLeft, barY, fillW, barH);

      ctx.fillStyle = COLORS.muted;
      ctx.font = "600 11.5px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(b.sub, padLeft + chartW + 8, barY + barH / 2);
    });
  }

  function renderTable() {
    const rows = state.countriesAgg;
    els.tableSummaryText.textContent = `Showing ${rows.length} countries (min ${state.minGames} games). Click any row to view individual games.`;

    if (!rows.length) {
      els.countryTableBody.innerHTML =
        '<tr><td colspan="11" style="text-align:center;color:#94a3b8;padding:24px;">No countries match the current filters.</td></tr>';
      return;
    }

    const html = rows
      .map((item, idx) => {
        const selectedClass = state.selectedCountryCode === item.code ? "selected-row" : "";
        return `
          <tr class="${selectedClass}" data-code="${escapeHtml(item.code)}">
            <td class="num">${idx + 1}</td>
            <td>
              <span class="country-cell">
                <span class="flag-badge">${escapeHtml(item.flag)}</span>
                <span>${escapeHtml(item.name)}</span>
                <span class="iso-tag">${escapeHtml(item.code)}</span>
              </span>
            </td>
            <td class="num"><strong>${item.games}</strong></td>
            <td class="num">${item.wins}</td>
            <td class="num">${item.draws}</td>
            <td class="num">${item.losses}</td>
            <td class="num"><span class="pct-badge pct-win">${fmtPct(item.win_pct)}</span></td>
            <td class="num"><span class="pct-badge pct-draw">${fmtPct(item.draw_pct)}</span></td>
            <td class="num"><span class="pct-badge pct-loss">${fmtPct(item.loss_pct)}</span></td>
            <td>
              <div class="micro-bar" title="Win ${fmtPct(item.win_pct)} | Draw ${fmtPct(item.draw_pct)} | Loss ${fmtPct(item.loss_pct)}">
                <div class="seg-w" style="width:${item.win_pct.toFixed(2)}%"></div>
                <div class="seg-d" style="width:${item.draw_pct.toFixed(2)}%"></div>
                <div class="seg-l" style="width:${item.loss_pct.toFixed(2)}%"></div>
              </div>
            </td>
            <td class="num">${item.opp_rating || "—"}</td>
          </tr>
        `;
      })
      .join("");

    els.countryTableBody.innerHTML = html;
  }

  function selectCountry(code) {
    state.selectedCountryCode = code;
    renderMainBarChart();
    renderBreakdownChart();
    renderTable();
    renderCountryDetail(code);
    els.countryDetailPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function closeDetailPanel() {
    state.selectedCountryCode = null;
    els.countryDetailPanel.classList.add("hidden");
    renderMainBarChart();
    renderBreakdownChart();
    renderTable();
  }

  function renderCountryDetail(code) {
    const meta = state.raw?.countries?.[code] || { code, name: code, flag: "🌐" };
    const games = state.filteredGames.filter((g) => g.country_code === code);
    if (!games.length) {
      closeDetailPanel();
      return;
    }

    const wins = games.filter((g) => g.outcome === "win").length;
    const draws = games.filter((g) => g.outcome === "draw").length;
    const losses = games.filter((g) => g.outcome === "loss").length;
    const whiteG = games.filter((g) => g.color === "white");
    const blackG = games.filter((g) => g.color === "black");
    const whiteWin = whiteG.length
      ? (whiteG.filter((g) => g.outcome === "win").length / whiteG.length) * 100
      : 0;
    const blackWin = blackG.length
      ? (blackG.filter((g) => g.outcome === "win").length / blackG.length) * 100
      : 0;

    els.detailHeading.textContent = `${meta.flag} ${meta.name} (${code})`;
    els.detailCountryNameSpan.textContent = meta.name;
    els.detailSubheading.textContent = `${games.length} filtered games • ${wins}W - ${draws}D - ${losses}L`;

    els.detailStatsRow.innerHTML = `
      <div class="detail-stat-box"><div class="lbl">Win %</div><div class="val" style="color:#4ade80">${fmtPct((wins / games.length) * 100)}</div></div>
      <div class="detail-stat-box"><div class="lbl">Loss %</div><div class="val" style="color:#f87171">${fmtPct((losses / games.length) * 100)}</div></div>
      <div class="detail-stat-box"><div class="lbl">Draw %</div><div class="val" style="color:#facc15">${fmtPct((draws / games.length) * 100)}</div></div>
      <div class="detail-stat-box"><div class="lbl">As White Win %</div><div class="val">${fmtPct(whiteWin)} <small style="color:#94a3b8;font-size:0.75rem">(${whiteG.length}G)</small></div></div>
      <div class="detail-stat-box"><div class="lbl">As Black Win %</div><div class="val">${fmtPct(blackWin)} <small style="color:#94a3b8;font-size:0.75rem">(${blackG.length}G)</small></div></div>
    `;

    els.detailGamesBody.innerHTML = games
      .slice(0, 60)
      .map((g) => {
        const badgeCls =
          g.outcome === "win"
            ? "pct-win"
            : g.outcome === "loss"
            ? "pct-loss"
            : "pct-draw";
        const ratingDiff = (g.my_rating || 0) - (g.opp_rating || 0);
        const diffText = ratingDiff > 0 ? `+${ratingDiff}` : `${ratingDiff}`;
        const ending = g.outcome === "win" ? g.opp_result : g.my_result;
        const modeLabel = g.time_class === "bullet" ? "⚡ Bullet" : "⏱ Rapid";
        return `
          <tr>
            <td>${escapeHtml(formatDate(g.end_time))}</td>
            <td><span class="iso-tag">${modeLabel}</span></td>
            <td>${g.color === "white" ? "⬜ White" : "⬛ Black"}</td>
            <td><span class="pct-badge ${badgeCls}">${g.outcome.toUpperCase()}</span></td>
            <td>${escapeHtml(ending || "—")}</td>
            <td>${escapeHtml(g.opp_username)} (${g.opp_rating || "?"})</td>
            <td>${diffText} (You: ${g.my_rating || "?"})</td>
            <td>${g.url ? `<a class="game-link" href="${escapeHtml(g.url)}" target="_blank" rel="noopener">View ↗</a>` : "—"}</td>
          </tr>
        `;
      })
      .join("");

    els.countryDetailPanel.classList.remove("hidden");
  }

  function showTooltipForItem(e, item) {
    els.tooltip.innerHTML = `
      <div class="tt-title">${escapeHtml(item.flag)} ${escapeHtml(item.name)} (${escapeHtml(item.code)})</div>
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
    if (left + rect.width > window.innerWidth - 10) {
      left = e.clientX - rect.width - pad;
    }
    if (top + rect.height > window.innerHeight - 10) {
      top = e.clientY - rect.height - pad;
    }
    els.tooltip.style.left = `${left}px`;
    els.tooltip.style.top = `${top}px`;
  }

  function hideTooltip() {
    els.tooltip.classList.add("hidden");
  }

  function attachCanvasInteraction(canvas, regionKey) {
    canvas.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const hit = state.hitRegions[regionKey].find(
        (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
      );
      if (hit) {
        showTooltipForItem(e, hit.item);
      } else {
        hideTooltip();
      }
    });

    canvas.addEventListener("mouseleave", hideTooltip);

    canvas.addEventListener("click", (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const hit = state.hitRegions[regionKey].find(
        (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
      );
      if (hit) {
        selectCountry(hit.item.code);
      }
    });
  }

  function exportCsv() {
    if (!state.countriesAgg.length) return;
    const headers = [
      "Rank",
      "Code",
      "Country",
      "Games",
      "Wins",
      "Draws",
      "Losses",
      "Win_Pct",
      "Draw_Pct",
      "Loss_Pct",
      "Net_Score",
      "Avg_Opp_Rating",
    ];
    const lines = [headers.join(",")];
    state.countriesAgg.forEach((c, idx) => {
      const safeName = `"${String(c.name).replace(/"/g, '""')}"`;
      lines.push(
        [
          idx + 1,
          c.code,
          safeName,
          c.games,
          c.wins,
          c.draws,
          c.losses,
          c.win_pct.toFixed(2),
          c.draw_pct.toFixed(2),
          c.loss_pct.toFixed(2),
          c.net,
          c.opp_rating,
        ].join(",")
      );
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${state.raw?.username || "chess"}_rapid_countries.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleRefresh(e) {
    e.preventDefault();
    const username = els.usernameInput.value.trim();
    if (!username) return;

    if (!window.location.protocol.startsWith("http")) {
      showStatus(
        "You opened index.html directly via file://. To live-refresh from Chess.com, open the dashboard using Launch Dashboard.bat (local server).",
        "info"
      );
      return;
    }

    els.refreshBtn.disabled = true;
    showStatus(`Starting rapid & bullet games refresh for "${username}"...`, "info");

    try {
      const resp = await fetch("/api/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, time_class: "rapid,bullet" }),
      });

      if (!resp.ok && resp.status !== 409) {
        throw new Error(`Server returned HTTP ${resp.status}`);
      }

      // Poll /api/status until done or error
      while (true) {
        await new Promise((r) => setTimeout(r, 900));
        const stRes = await fetch("/api/status", { cache: "no-store" });
        const st = await stRes.json();
        showStatus(st.message || "Fetching...", st.status === "error" ? "error" : "info");

        if (st.status === "done") {
          const dataRes = await fetch("/api/data", { cache: "no-store" });
          const newData = await dataRes.json();
          setData(newData);
          showStatus(`Successfully updated rapid & bullet games for ${newData.username}!`, "success");
          setTimeout(hideStatus, 4500);
          break;
        }
        if (st.status === "error") {
          break;
        }
      }
    } catch (err) {
      showStatus(`Refresh failed: ${err.message}`, "error");
    } finally {
      els.refreshBtn.disabled = false;
    }
  }

  function bindEvents() {
    els.refreshForm.addEventListener("submit", handleRefresh);
    els.exportCsvBtn.addEventListener("click", exportCsv);

    els.sortSelect.addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      recomputeAndRender();
    });

    els.minGamesInput.addEventListener("input", (e) => {
      const val = Math.max(1, parseInt(e.target.value || "1", 10));
      state.minGames = val;
      document.querySelectorAll("#minGamesPresets .pill").forEach((p) => {
        p.classList.toggle("active", Number(p.dataset.min) === val);
      });
      recomputeAndRender();
    });

    els.minGamesPresets.addEventListener("click", (e) => {
      const btn = e.target.closest(".pill");
      if (!btn) return;
      const val = Number(btn.dataset.min);
      state.minGames = val;
      els.minGamesInput.value = val;
      document.querySelectorAll("#minGamesPresets .pill").forEach((p) => {
        p.classList.toggle("active", p === btn);
      });
      recomputeAndRender();
    });

    els.timeClassFilter.addEventListener("change", (e) => {
      state.timeClassFilter = e.target.value;
      recomputeAndRender();
    });

    els.colorFilter.addEventListener("change", (e) => {
      state.colorFilter = e.target.value;
      recomputeAndRender();
    });

    els.ratedFilter.addEventListener("change", (e) => {
      state.ratedFilter = e.target.value;
      recomputeAndRender();
    });

    els.dateFilter.addEventListener("change", (e) => {
      state.dateDays = e.target.value;
      recomputeAndRender();
    });

    els.topNSelect.addEventListener("change", (e) => {
      state.topN = e.target.value;
      recomputeAndRender();
    });

    els.searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      recomputeAndRender();
    });

    els.mainChartModes.addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      state.mainChartMode = btn.dataset.mode;
      document.querySelectorAll("#mainChartModes .tab-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      renderMainBarChart();
    });

    els.clearCountryFocusBtn.addEventListener("click", closeDetailPanel);
    els.closeDetailBtn.addEventListener("click", closeDetailPanel);

    els.countryTableBody.addEventListener("click", (e) => {
      const tr = e.target.closest("tr[data-code]");
      if (tr) selectCountry(tr.dataset.code);
    });

    // Table header sorting
    els.countryTable.querySelectorAll("th.sortable").forEach((th) => {
      th.addEventListener("click", () => {
        const key = th.dataset.sort;
        const mapDefault = {
          loss_pct: ["loss_pct_desc", "loss_pct_asc"],
          win_pct: ["win_pct_desc", "win_pct_asc"],
          draw_pct: ["draw_pct_desc", "win_pct_desc"],
          games: ["games_desc", "games_asc"],
          wins: ["wins_desc", "games_desc"],
          draws: ["draws_desc", "games_desc"],
          losses: ["losses_desc", "games_desc"],
          opp_rating: ["opp_rating_desc", "games_desc"],
          name: ["name_asc", "name_desc"],
        };
        const pair = mapDefault[key] || ["loss_pct_desc", "loss_pct_asc"];
        state.sortBy = state.sortBy === pair[0] ? pair[1] : pair[0];

        // Sync dropdown if matching option exists
        const opt = Array.from(els.sortSelect.options).find(
          (o) => o.value === state.sortBy
        );
        if (opt) els.sortSelect.value = state.sortBy;

        els.countryTable
          .querySelectorAll("th.sortable")
          .forEach((h) => h.classList.remove("sort-active"));
        th.classList.add("sort-active");

        recomputeAndRender();
      });
    });

    attachCanvasInteraction(els.mainBarCanvas, "main");
    attachCanvasInteraction(els.groupedBarCanvas, "grouped");

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        renderMainBarChart();
        renderGroupedBarChart();
        renderBreakdownChart();
      }, 120);
    });

    // Primary Tab Switching (Country Analysis vs Openings & Board Search)
    const countryView = document.getElementById("countryTabView");
    const openingsView = document.getElementById("openingsTabView");
    document.querySelectorAll(".main-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        document.querySelectorAll(".main-tab-btn").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", active ? "true" : "false");
        });
        const isOpenings = target === "openings";
        countryView.classList.toggle("hidden", isOpenings);
        openingsView.classList.toggle("hidden", !isOpenings);

        if (isOpenings) {
          window.OpeningsModule?.setVisible(true);
        } else {
          window.OpeningsModule?.setVisible(false);
          renderMainBarChart();
          renderGroupedBarChart();
          renderBreakdownChart();
        }
      });
    });
  }

  init();
})();
