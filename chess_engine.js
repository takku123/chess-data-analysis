/**
 * Lightweight, zero-dependency standard Chess engine for SAN replay,
 * FEN import/export, legal move generation, and board position hashing.
 */
window.ChessEngine = (() => {
  "use strict";

  const FILES = "abcdefgh";
  const INITIAL_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

  const KNIGHT_DELTAS = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const KING_DELTAS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1],
  ];

  function isWhitePiece(p) {
    return p !== null && p >= "A" && p <= "Z";
  }

  function pieceColor(p) {
    if (!p) return null;
    return p >= "A" && p <= "Z" ? "w" : "b";
  }

  function sqToAlgebraic(sq) {
    const r = Math.floor(sq / 8);
    const c = sq % 8;
    return FILES[c] + String(8 - r);
  }

  function algebraicToSq(alg) {
    if (!alg || alg.length !== 2) return -1;
    const c = FILES.indexOf(alg[0]);
    const r = 8 - parseInt(alg[1], 10);
    if (c < 0 || c > 7 || Number.isNaN(r) || r < 0 || r > 7) return -1;
    return r * 8 + c;
  }

  function cloneState(s) {
    return {
      board: s.board.slice(),
      turn: s.turn,
      castling: { ...s.castling },
      ep: s.ep,
      halfmove: s.halfmove,
      fullmove: s.fullmove,
    };
  }

  function fromFen(fenStr) {
    const parts = String(fenStr || "").trim().split(/\s+/);
    if (!parts[0]) throw new Error("Empty FEN string.");

    const rows = parts[0].split("/");
    if (rows.length !== 8) throw new Error("FEN board must have 8 ranks.");

    const board = new Array(64).fill(null);
    for (let r = 0; r < 8; r += 1) {
      let c = 0;
      for (const ch of rows[r]) {
        if (ch >= "1" && ch <= "8") {
          c += parseInt(ch, 10);
        } else if ("pnbrqkPNBRQK".includes(ch)) {
          if (c > 7) throw new Error("Invalid rank width in FEN.");
          board[r * 8 + c] = ch;
          c += 1;
        } else {
          throw new Error(`Invalid character '${ch}' in FEN.`);
        }
      }
      if (c !== 8) throw new Error("Invalid rank length in FEN.");
    }

    const turn = parts[1] === "b" ? "b" : "w";
    const castStr = parts[2] || "-";
    const castling = {
      K: castStr.includes("K"),
      Q: castStr.includes("Q"),
      k: castStr.includes("k"),
      q: castStr.includes("q"),
    };
    const ep = parts[3] && parts[3] !== "-" ? algebraicToSq(parts[3]) : -1;
    const halfmove = parts[4] ? parseInt(parts[4], 10) || 0 : 0;
    const fullmove = parts[5] ? parseInt(parts[5], 10) || 1 : 1;

    return { board, turn, castling, ep, halfmove, fullmove };
  }

  function createInitialState() {
    return fromFen(INITIAL_FEN);
  }

  function boardPlacementOnly(board) {
    let out = "";
    for (let r = 0; r < 8; r += 1) {
      let empty = 0;
      for (let c = 0; c < 8; c += 1) {
        const p = board[r * 8 + c];
        if (!p) {
          empty += 1;
        } else {
          if (empty > 0) {
            out += String(empty);
            empty = 0;
          }
          out += p;
        }
      }
      if (empty > 0) out += String(empty);
      if (r < 7) out += "/";
    }
    return out;
  }

  function boardKey(state, includeTurn = true) {
    const placement = boardPlacementOnly(state.board);
    return includeTurn ? `${placement} ${state.turn}` : placement;
  }

  function toFen(state) {
    const placement = boardPlacementOnly(state.board);
    let cast = "";
    if (state.castling.K) cast += "K";
    if (state.castling.Q) cast += "Q";
    if (state.castling.k) cast += "k";
    if (state.castling.q) cast += "q";
    if (!cast) cast = "-";
    const epStr = state.ep >= 0 ? sqToAlgebraic(state.ep) : "-";
    return `${placement} ${state.turn} ${cast} ${epStr} ${state.halfmove} ${state.fullmove}`;
  }

  function isSquareAttacked(board, sq, byColor) {
    const r = Math.floor(sq / 8);
    const c = sq % 8;

    // Pawn attacks
    if (byColor === "w") {
      // White pawns sit on r + 1 and attack r
      if (r + 1 < 8) {
        if (c - 1 >= 0 && board[(r + 1) * 8 + (c - 1)] === "P") return true;
        if (c + 1 < 8 && board[(r + 1) * 8 + (c + 1)] === "P") return true;
      }
    } else {
      if (r - 1 >= 0) {
        if (c - 1 >= 0 && board[(r - 1) * 8 + (c - 1)] === "p") return true;
        if (c + 1 < 8 && board[(r - 1) * 8 + (c + 1)] === "p") return true;
      }
    }

    // Knight attacks
    const enemyKnight = byColor === "w" ? "N" : "n";
    for (const [dr, dc] of KNIGHT_DELTAS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        if (board[nr * 8 + nc] === enemyKnight) return true;
      }
    }

    // King attacks
    const enemyKing = byColor === "w" ? "K" : "k";
    for (const [dr, dc] of KING_DELTAS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        if (board[nr * 8 + nc] === enemyKing) return true;
      }
    }

    // Bishop / Queen diagonal rays
    const enemyBishop = byColor === "w" ? "B" : "b";
    const enemyQueen = byColor === "w" ? "Q" : "q";
    for (const [dr, dc] of BISHOP_DIRS) {
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr * 8 + nc];
        if (p) {
          if (p === enemyBishop || p === enemyQueen) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    // Rook / Queen orthogonal rays
    const enemyRook = byColor === "w" ? "R" : "r";
    for (const [dr, dc] of ROOK_DIRS) {
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr * 8 + nc];
        if (p) {
          if (p === enemyRook || p === enemyQueen) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    return false;
  }

  function findKing(board, color) {
    const k = color === "w" ? "K" : "k";
    return board.indexOf(k);
  }

  function inCheck(state, color) {
    const kSq = findKing(state.board, color);
    if (kSq < 0) return false;
    return isSquareAttacked(state.board, kSq, color === "w" ? "b" : "w");
  }

  function applyMoveUnchecked(state, move) {
    const next = cloneState(state);
    const b = next.board;
    const piece = b[move.from];
    const captured = b[move.to];
    const us = state.turn;
    const them = us === "w" ? "b" : "w";

    b[move.from] = null;

    // En passant capture
    if (move.isEp) {
      const capSq = us === "w" ? move.to + 8 : move.to - 8;
      b[capSq] = null;
    }

    // Castling rook move
    if (move.castle === "K") {
      b[63] = null;
      b[61] = "R";
    } else if (move.castle === "Q") {
      b[56] = null;
      b[59] = "R";
    } else if (move.castle === "k") {
      b[7] = null;
      b[5] = "r";
    } else if (move.castle === "q") {
      b[0] = null;
      b[3] = "r";
    }

    // Place moved or promoted piece
    if (move.promo) {
      b[move.to] = us === "w" ? move.promo.toUpperCase() : move.promo.toLowerCase();
    } else {
      b[move.to] = piece;
    }

    // Update castling rights
    if (piece === "K") {
      next.castling.K = false;
      next.castling.Q = false;
    } else if (piece === "k") {
      next.castling.k = false;
      next.castling.q = false;
    }
    if (move.from === 63 || move.to === 63) next.castling.K = false;
    if (move.from === 56 || move.to === 56) next.castling.Q = false;
    if (move.from === 7 || move.to === 7) next.castling.k = false;
    if (move.from === 0 || move.to === 0) next.castling.q = false;

    // Update en passant target
    if ((piece === "P" || piece === "p") && Math.abs(move.to - move.from) === 16) {
      next.ep = (move.from + move.to) / 2;
    } else {
      next.ep = -1;
    }

    next.halfmove = piece === "P" || piece === "p" || captured || move.isEp ? 0 : state.halfmove + 1;
    if (us === "b") next.fullmove += 1;
    next.turn = them;
    return next;
  }

  function generatePseudoMoves(state) {
    const moves = [];
    const b = state.board;
    const us = state.turn;
    const isW = us === "w";

    for (let sq = 0; sq < 64; sq += 1) {
      const p = b[sq];
      if (!p || pieceColor(p) !== us) continue;

      const r = Math.floor(sq / 8);
      const c = sq % 8;
      const upper = p.toUpperCase();

      if (upper === "P") {
        const dir = isW ? -1 : 1;
        const startRank = isW ? 6 : 1;
        const promoRank = isW ? 0 : 7;

        // Forward 1
        const f1 = (r + dir) * 8 + c;
        if (r + dir >= 0 && r + dir < 8 && !b[f1]) {
          if (r + dir === promoRank) {
            for (const pr of ["Q", "R", "B", "N"]) {
              moves.push({ from: sq, to: f1, promo: pr, piece: upper });
            }
          } else {
            moves.push({ from: sq, to: f1, piece: upper });
            // Forward 2
            if (r === startRank) {
              const f2 = (r + 2 * dir) * 8 + c;
              if (!b[f2]) {
                moves.push({ from: sq, to: f2, piece: upper });
              }
            }
          }
        }

        // Captures + En passant
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          const nr = r + dir;
          if (nc < 0 || nc > 7 || nr < 0 || nr > 7) continue;
          const target = nr * 8 + nc;
          const occ = b[target];
          if (occ && pieceColor(occ) !== us) {
            if (nr === promoRank) {
              for (const pr of ["Q", "R", "B", "N"]) {
                moves.push({ from: sq, to: target, promo: pr, piece: upper, capture: true });
              }
            } else {
              moves.push({ from: sq, to: target, piece: upper, capture: true });
            }
          } else if (target === state.ep) {
            moves.push({ from: sq, to: target, piece: upper, capture: true, isEp: true });
          }
        }
      } else if (upper === "N") {
        for (const [dr, dc] of KNIGHT_DELTAS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
          const target = nr * 8 + nc;
          const occ = b[target];
          if (!occ || pieceColor(occ) !== us) {
            moves.push({ from: sq, to: target, piece: upper, capture: Boolean(occ) });
          }
        }
      } else if (upper === "B" || upper === "R" || upper === "Q") {
        const dirs =
          upper === "B"
            ? BISHOP_DIRS
            : upper === "R"
            ? ROOK_DIRS
            : [...BISHOP_DIRS, ...ROOK_DIRS];
        for (const [dr, dc] of dirs) {
          let nr = r + dr;
          let nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const target = nr * 8 + nc;
            const occ = b[target];
            if (!occ) {
              moves.push({ from: sq, to: target, piece: upper, capture: false });
            } else {
              if (pieceColor(occ) !== us) {
                moves.push({ from: sq, to: target, piece: upper, capture: true });
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      } else if (upper === "K") {
        for (const [dr, dc] of KING_DELTAS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
          const target = nr * 8 + nc;
          const occ = b[target];
          if (!occ || pieceColor(occ) !== us) {
            moves.push({ from: sq, to: target, piece: upper, capture: Boolean(occ) });
          }
        }
        // Castling
        const them = isW ? "b" : "w";
        if (isW && sq === 60 && !isSquareAttacked(b, 60, them)) {
          if (
            state.castling.K &&
            b[63] === "R" &&
            !b[61] &&
            !b[62] &&
            !isSquareAttacked(b, 61, them) &&
            !isSquareAttacked(b, 62, them)
          ) {
            moves.push({ from: 60, to: 62, piece: "K", castle: "K" });
          }
          if (
            state.castling.Q &&
            b[56] === "R" &&
            !b[59] &&
            !b[58] &&
            !b[57] &&
            !isSquareAttacked(b, 59, them) &&
            !isSquareAttacked(b, 58, them)
          ) {
            moves.push({ from: 60, to: 58, piece: "K", castle: "Q" });
          }
        } else if (!isW && sq === 4 && !isSquareAttacked(b, 4, them)) {
          if (
            state.castling.k &&
            b[7] === "r" &&
            !b[5] &&
            !b[6] &&
            !isSquareAttacked(b, 5, them) &&
            !isSquareAttacked(b, 6, them)
          ) {
            moves.push({ from: 4, to: 6, piece: "K", castle: "k" });
          }
          if (
            state.castling.q &&
            b[0] === "r" &&
            !b[3] &&
            !b[2] &&
            !b[1] &&
            !isSquareAttacked(b, 3, them) &&
            !isSquareAttacked(b, 2, them)
          ) {
            moves.push({ from: 4, to: 2, piece: "K", castle: "q" });
          }
        }
      }
    }
    return moves;
  }

  function legalMoves(state) {
    const us = state.turn;
    const pseudo = generatePseudoMoves(state);
    const legal = [];
    for (const m of pseudo) {
      const next = applyMoveUnchecked(state, m);
      if (!inCheck(next, us)) {
        legal.push(m);
      }
    }
    return legal;
  }

  function moveToSan(state, move, allLegal) {
    if (move.castle === "K" || move.castle === "k") {
      const next = applyMoveUnchecked(state, move);
      return inCheck(next, next.turn) ? "O-O+" : "O-O";
    }
    if (move.castle === "Q" || move.castle === "q") {
      const next = applyMoveUnchecked(state, move);
      return inCheck(next, next.turn) ? "O-O-O+" : "O-O-O";
    }

    const movesList = allLegal || legalMoves(state);
    let san = "";
    const fromR = Math.floor(move.from / 8);
    const fromC = move.from % 8;

    if (move.piece === "P") {
      if (move.capture) {
        san += FILES[fromC] + "x";
      }
      san += sqToAlgebraic(move.to);
      if (move.promo) san += "=" + move.promo;
    } else {
      san += move.piece;
      const others = movesList.filter(
        (m) => m !== move && m.piece === move.piece && m.to === move.to && m.from !== move.from
      );
      if (others.length > 0) {
        const sameFile = others.some((m) => m.from % 8 === fromC);
        const sameRank = others.some((m) => Math.floor(m.from / 8) === fromR);
        if (!sameFile) san += FILES[fromC];
        else if (!sameRank) san += String(8 - fromR);
        else san += FILES[fromC] + String(8 - fromR);
      }
      if (move.capture) san += "x";
      san += sqToAlgebraic(move.to);
    }

    const next = applyMoveUnchecked(state, move);
    if (inCheck(next, next.turn)) {
      const replyMoves = legalMoves(next);
      san += replyMoves.length === 0 ? "#" : "+";
    }
    return san;
  }

  function parseSanAndApply(state, rawSan) {
    const clean = String(rawSan || "").replace(/[+#!?]+$/g, "").trim();
    if (!clean) return null;

    const moves = legalMoves(state);

    if (clean === "O-O" || clean === "0-0") {
      const m = moves.find((mv) => mv.castle === "K" || mv.castle === "k");
      return m ? { move: m, state: applyMoveUnchecked(state, m) } : null;
    }
    if (clean === "O-O-O" || clean === "0-0-0") {
      const m = moves.find((mv) => mv.castle === "Q" || mv.castle === "q");
      return m ? { move: m, state: applyMoveUnchecked(state, m) } : null;
    }

    let body = clean;
    let promo = null;
    const eqIdx = body.indexOf("=");
    if (eqIdx !== -1) {
      promo = body.slice(eqIdx + 1).toUpperCase();
      body = body.slice(0, eqIdx);
    } else if (body.length >= 3 && "QRBN".includes(body[body.length - 1]) && /[18]/.test(body[body.length - 2])) {
      promo = body[body.length - 1];
      body = body.slice(0, -1);
    }

    let piece = "P";
    if ("NBRQK".includes(body[0])) {
      piece = body[0];
      body = body.slice(1);
    }

    body = body.replace(/x/g, "");
    if (body.length < 2) return null;

    const destAlg = body.slice(-2);
    const toSq = algebraicToSq(destAlg);
    if (toSq < 0) return null;

    const disambig = body.slice(0, -2);
    let fromFile = -1;
    let fromRank = -1;
    for (const ch of disambig) {
      if (ch >= "a" && ch <= "h") fromFile = FILES.indexOf(ch);
      else if (ch >= "1" && ch <= "8") fromRank = 8 - parseInt(ch, 10);
    }

    const match = moves.find((m) => {
      if (m.piece !== piece || m.to !== toSq) return false;
      if (promo && m.promo !== promo) return false;
      if (!promo && m.promo) return false;
      if (fromFile !== -1 && m.from % 8 !== fromFile) return false;
      if (fromRank !== -1 && Math.floor(m.from / 8) !== fromRank) return false;
      return true;
    });

    if (!match) return null;
    return { move: match, state: applyMoveUnchecked(state, match) };
  }

  return {
    INITIAL_FEN,
    FILES,
    createInitialState,
    cloneState,
    fromFen,
    toFen,
    boardKey,
    pieceColor,
    isWhitePiece,
    sqToAlgebraic,
    algebraicToSq,
    legalMoves,
    applyMove: applyMoveUnchecked,
    moveToSan,
    parseSanAndApply,
  };
})();
