"use client"

import { useState, useEffect, useCallback } from "react"
import { useAds } from "@/hooks/use-ads"
import { AdGate } from "@/components/ad-gate"

// ─── Types ────────────────────────────────────────────────────────────────────

type Cell   = "X" | "O" | null
type Mode   = "menu" | "pvp" | "pvc"
type Diff   = "easy" | "medium" | "hard"
type Result = "X" | "O" | "draw" | null

const WINNING_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

function checkWinner(b: Cell[]): { winner: "X" | "O"; line: number[] } | null {
  for (const [a, c, d] of WINNING_LINES) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) {
      return { winner: b[a] as "X" | "O", line: [a, c, d] }
    }
  }
  return null
}

function isDraw(b: Cell[]): boolean {
  return b.every(c => c !== null) && !checkWinner(b)
}

// ─── Minimax ──────────────────────────────────────────────────────────────────

function minimax(b: Cell[], isMax: boolean, depth: number): number {
  const w = checkWinner(b)
  if (w) return w.winner === "O" ? 10 - depth : depth - 10
  if (b.every(c => c !== null)) return 0
  const moves = b.map((c, i) => c === null ? i : -1).filter(i => i !== -1)
  if (isMax) {
    let best = -Infinity
    for (const i of moves) {
      b[i] = "O"; best = Math.max(best, minimax(b, false, depth + 1)); b[i] = null
    }
    return best
  }
  let best = Infinity
  for (const i of moves) {
    b[i] = "X"; best = Math.min(best, minimax(b, true, depth + 1)); b[i] = null
  }
  return best
}

function getBestMove(board: Cell[], diff: Diff): number {
  const empty = board.map((c, i) => c === null ? i : -1).filter(i => i !== -1)
  if (diff === "easy") return empty[Math.floor(Math.random() * empty.length)]
  if (diff === "medium" && Math.random() < 0.45) return empty[Math.floor(Math.random() * empty.length)]
  const copy = [...board]
  let bestScore = -Infinity, bestMove = empty[0]
  for (const i of empty) {
    copy[i] = "O"
    const score = minimax(copy, false, 0)
    copy[i] = null
    if (score > bestScore) { bestScore = score; bestMove = i }
  }
  return bestMove
}

// ─── SVG Pieces ───────────────────────────────────────────────────────────────

function PieceX({ glow }: { glow?: boolean }) {
  return (
    <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden>
      <defs>
        <filter id="fx-x" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="1.5" dy="2" stdDeviation="2" floodColor="#1a0500" floodOpacity="0.9" />
          <feDropShadow dx="-0.5" dy="-0.5" stdDeviation="0.8" floodColor="#f5c87a" floodOpacity="0.35" />
        </filter>
      </defs>
      <line x1="16" y1="16" x2="64" y2="64"
        stroke={glow ? "#f59e0b" : "#7c2d12"}
        strokeWidth="11" strokeLinecap="round"
        filter="url(#fx-x)"
        style={{ transition: "stroke .3s" }}
      />
      <line x1="64" y1="16" x2="16" y2="64"
        stroke={glow ? "#f59e0b" : "#7c2d12"}
        strokeWidth="11" strokeLinecap="round"
        filter="url(#fx-x)"
      />
    </svg>
  )
}

function PieceO({ glow }: { glow?: boolean }) {
  return (
    <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden>
      <defs>
        <filter id="fx-o" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="1.5" dy="2" stdDeviation="2" floodColor="#1a0500" floodOpacity="0.9" />
          <feDropShadow dx="-0.5" dy="-0.5" stdDeviation="0.8" floodColor="#f5c87a" floodOpacity="0.35" />
        </filter>
      </defs>
      <circle cx="40" cy="40" r="25"
        fill="none"
        stroke={glow ? "#f59e0b" : "#14532d"}
        strokeWidth="11" strokeLinecap="round"
        filter="url(#fx-o)"
        style={{ transition: "stroke .3s" }}
      />
    </svg>
  )
}

// ─── Win Line ─────────────────────────────────────────────────────────────────

function WinLine({ line }: { line: number[] }) {
  const c = (i: number) => ({
    x: (i % 3) * 33.33 + 16.67,
    y: Math.floor(i / 3) * 33.33 + 16.67,
  })
  const a = c(line[0]), b = c(line[2])
  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <line
        x1={a.x} y1={a.y} x2={b.x} y2={b.y}
        stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round"
        strokeDasharray="130" strokeDashoffset="130"
        style={{ animation: "woodDrawLine 0.45s cubic-bezier(.4,0,.2,1) forwards" }}
        opacity="0.85"
      />
    </svg>
  )
}

// ─── Score Card ───────────────────────────────────────────────────────────────

function ScoreCard({
  label, score, mark, active,
}: { label: string; score: number; mark: "X" | "O"; active: boolean }) {
  return (
    <div className={`
      relative flex flex-col items-center gap-1 px-4 py-2.5 rounded-[3px]
      border-2 transition-all duration-300 min-w-[80px]
      ${active
        ? "border-[#f59e0b] shadow-[0_0_18px_rgba(245,158,11,0.45)] bg-[#3d1a05]/70"
        : "border-[#6b3a1f]/50 bg-[#2a1005]/50"}
    `}>
      {active && (
        <span className="absolute -top-2 left-1/2 -translate-x-1/2 text-[8px] font-mono
          tracking-widest text-[#f59e0b] bg-[#1a0a02] px-1.5 border border-[#f59e0b]/40 rounded-sm uppercase">
          Turn
        </span>
      )}
      <div className="w-7 h-7">
        {mark === "X" ? <PieceX /> : <PieceO />}
      </div>
      <span className="text-[10px] tracking-[0.25em] text-[#c4934a] font-mono uppercase leading-none truncate max-w-[70px]">
        {label}
      </span>
      <span className="text-2xl font-bold text-[#f5e6c0] font-serif leading-none">{score}</span>
    </div>
  )
}

// ─── Menu ─────────────────────────────────────────────────────────────────────

function GameMenu({ onStart }: { onStart: (m: Mode) => void }) {
  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-[9px] tracking-[0.45em] text-[#c4934a] uppercase font-mono">
        Choose Your Mode
      </p>
      {([
        {
          mode: "pvp" as Mode,
          title: "Player vs Player",
          sub: "Two players · same device",
          icon: "⚔",
        },
        {
          mode: "pvc" as Mode,
          title: "Player vs Computer",
          sub: "Challenge the AI",
          icon: "🤖",
        },
      ] as const).map(({ mode, title, sub }) => (
        <button
          key={mode}
          onClick={() => onStart(mode)}
          className="wood-mode-btn w-full"
        >
          <span className="flex flex-col gap-0.5">
            <span className="text-base font-bold font-serif text-[#f5e6c0] tracking-wide">{title}</span>
            <span className="text-[11px] font-mono text-[#c4934a]">{sub}</span>
          </span>
        </button>
      ))}
    </div>
  )
}

// ─── Difficulty Tabs ──────────────────────────────────────────────────────────

function DiffTabs({ value, onChange }: { value: Diff; onChange: (d: Diff) => void }) {
  const opts: { key: Diff; label: string }[] = [
    { key: "easy",   label: "Easy"   },
    { key: "medium", label: "Medium" },
    { key: "hard",   label: "Hard"   },
  ]
  return (
    <div className="flex gap-1.5 bg-[#1a0a02]/60 p-1 rounded-[3px] border border-[#5c3215]/40">
      {opts.map(o => (
        <button
          key={o.key}
          onClick={() => onChange(o.key)}
          className={`
            px-3 py-1 text-[11px] font-mono tracking-wider uppercase rounded-[2px]
            transition-all duration-200
            ${value === o.key
              ? "bg-[#d97706] text-[#1a0a02] font-bold shadow-[0_0_8px_rgba(217,119,6,0.5)]"
              : "text-[#c4934a] hover:text-[#f5e6c0]"}
          `}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ─── Main TicTacToe Component ─────────────────────────────────────────────────

export function TicTacToe() {
  const [mode,        setMode]        = useState<Mode>("menu")
  const [pendingMode, setPendingMode] = useState<Mode | null>(null)
  const [board,       setBoard]       = useState<Cell[]>(Array(9).fill(null))
  const [xIsNext,     setXIsNext]     = useState(true)
  const [result,      setResult]      = useState<Result>(null)
  const [winLine,     setWinLine]     = useState<number[] | null>(null)
  const [scores,      setScores]      = useState({ X: 0, O: 0, draw: 0 })
  const [diff,        setDiff]        = useState<Diff>("hard")
  const [aiThink,     setAiThink]     = useState(false)
  const [revealed,    setRevealed]    = useState<boolean[]>(Array(9).fill(false))

  const { adsChecked, showGate, sdkReady, adReady, fireAd } = useAds()

  const pLabel = (cell: "X" | "O") =>
    mode === "pvp" ? (cell === "X" ? "Player 1" : "Player 2")
                   : (cell === "X" ? "You" : "AI")

  const statusText = () => {
    if (result === "draw") return "It's a Draw!"
    if (result)            return `${pLabel(result)} Wins!`
    if (aiThink)           return "AI is thinking..."
    return `${pLabel(xIsNext ? "X" : "O")}'s Turn`
  }

  // mark a cell and check game state
  const applyMove = useCallback((next: Cell[], idx: number, mark: "X" | "O") => {
    next[idx] = mark
    setBoard([...next])
    setRevealed(r => { const n = [...r]; n[idx] = true; return n })
    const win = checkWinner(next)
    if (win) {
      setWinLine(win.line)
      setResult(win.winner)
      setScores(s => ({ ...s, [win.winner]: (s as Record<string, number>)[win.winner] + 1 }))
    } else if (isDraw(next)) {
      setResult("draw")
      setScores(s => ({ ...s, draw: s.draw + 1 }))
    } else {
      setXIsNext(mark === "X" ? false : true)
    }
  }, [])

  const handleClick = useCallback((i: number) => {
    if (board[i] || result || aiThink) return
    if (mode === "pvc" && !xIsNext) return
    const next = [...board]
    applyMove(next, i, xIsNext ? "X" : "O")
  }, [board, result, aiThink, mode, xIsNext, applyMove])

  // AI turn
  useEffect(() => {
    if (mode !== "pvc" || xIsNext || result || aiThink) return
    setAiThink(true)
    const t = setTimeout(() => {
      const next = [...board]
      const move = getBestMove(next, diff)
      applyMove(next, move, "O")
      setAiThink(false)
    }, 620)
    return () => clearTimeout(t)
  }, [mode, xIsNext, result, board, diff, aiThink, applyMove])

  const resetBoard = () => {
    setBoard(Array(9).fill(null))
    setResult(null)
    setWinLine(null)
    setXIsNext(true)
    setAiThink(false)
    setRevealed(Array(9).fill(false))
  }

  const backToMenu = () => {
    resetBoard()
    setScores({ X: 0, O: 0, draw: 0 })
    setMode("menu")
    setPendingMode(null)
  }

  // Called when user taps a mode button — gate through ad first
  const startMode = (m: Mode) => {
    resetBoard()
    if (showGate && !adReady) {
      // Ad configured and not yet shown — queue the mode and show AdGate
      setPendingMode(m)
    } else {
      // No ad or already watched — go straight to game
      setMode(m)
    }
  }

  // Called by AdGate "Watch Ad" button — fires ad then starts the queued mode
  const handleAdDone = async () => {
    await fireAd()
    if (pendingMode) {
      setMode(pendingMode)
      setPendingMode(null)
    }
  }

  return (
    <main
      className="relative min-h-screen w-full flex flex-col items-center justify-center overflow-hidden"
      style={{ backgroundColor: "#1a0a02" }}
    >
      {/* Ad Gate — shown fullscreen when user taps a mode and ad is configured */}
      {pendingMode && !adReady && adsChecked && (
        <AdGate sdkReady={sdkReady} pageType="download" onAdDone={handleAdDone} />
      )}
      {/* CSS wood-grain background */}
      <div className="absolute inset-0 z-0 pointer-events-none select-none overflow-hidden">
        <svg className="absolute inset-0 w-full h-full" aria-hidden preserveAspectRatio="xMidYMid slice">
          <defs>
            <filter id="bg-grain">
              <feTurbulence type="fractalNoise" baseFrequency="0.025 0.6" numOctaves="5" seed="3" result="noise" />
              <feColorMatrix type="saturate" values="0" in="noise" result="gray" />
              <feBlend in="SourceGraphic" in2="gray" mode="multiply" />
            </filter>
          </defs>
          <rect width="100%" height="100%" fill="#2a0f04" filter="url(#bg-grain)" />
        </svg>
        {/* radial vignette */}
        <div className="absolute inset-0"
          style={{ background: "radial-gradient(ellipse 90% 80% at 50% 40%, rgba(61,26,5,.3) 0%, #1a0a02 75%)" }}
        />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-5 px-5 py-10 w-full max-w-[340px]">

        {/* Title */}
        <div className="flex flex-col items-center gap-0.5 mb-1">
          <div className="flex items-center gap-3">
            <div className="h-px w-8 bg-gradient-to-r from-transparent to-[#f59e0b]/50" />
            <span className="text-[9px] tracking-[0.5em] text-[#c4934a] uppercase font-mono">Woodcraft</span>
            <div className="h-px w-8 bg-gradient-to-l from-transparent to-[#f59e0b]/50" />
          </div>
          <h1
            className="text-[2.6rem] font-bold text-[#f5e6c0] tracking-tight font-serif leading-none text-center"
            style={{
              textShadow: "0 2px 10px rgba(61,26,5,.95), 0 0 28px rgba(245,158,11,.18)",
            }}
          >
            Tic Tac Toe
          </h1>
        </div>

        {/* ── MENU ─────────────────────────────────────────────────────── */}
        {mode === "menu" && <GameMenu onStart={startMode} />}

        {/* ── GAME ─────────────────────────────────────────────────────── */}
        {mode !== "menu" && (
          <>
            {/* Difficulty */}
            {mode === "pvc" && (
              <DiffTabs value={diff} onChange={d => { setDiff(d); resetBoard() }} />
            )}

            {/* Scoreboard */}
            <div className="flex items-center justify-center gap-3 w-full">
              <ScoreCard
                label={pLabel("X")}
                score={scores.X}
                mark="X"
                active={!result && xIsNext && !aiThink}
              />
              <div className="flex flex-col items-center gap-0 px-2">
                <span className="text-[8px] font-mono tracking-widest text-[#c4934a] uppercase">Draw</span>
                <span className="text-xl font-bold text-[#c4934a] font-serif">{scores.draw}</span>
              </div>
              <ScoreCard
                label={pLabel("O")}
                score={scores.O}
                mark="O"
                active={!result && !xIsNext && !aiThink}
              />
            </div>

            {/* Status */}
            <p
              className="text-sm font-mono tracking-wide text-center h-5 leading-5 transition-colors duration-300"
              style={{
                color: result ? "#f59e0b" : "#e8d5a0",
                textShadow: result ? "0 0 12px rgba(245,158,11,.6)" : "none",
              }}
            >
              {statusText()}
            </p>

            {/* Board */}
            <div className="relative w-full" style={{ paddingBottom: "100%" }}>
              <div
                className="absolute inset-0 rounded-[6px] overflow-hidden"
                style={{
                  background: "linear-gradient(135deg, #8B5E3C 0%, #C4883F 18%, #A0632A 35%, #D4933A 50%, #8B5020 65%, #B87333 80%, #9A6228 100%)",
                  boxShadow: "0 16px 56px rgba(0,0,0,.85), inset 0 1px 0 rgba(245,200,122,.15), inset 0 -2px 0 rgba(0,0,0,.5), inset 2px 0 0 rgba(245,200,122,.07), inset -2px 0 0 rgba(0,0,0,.3)",
                }}
              >
                {/* SVG wood grain pattern */}
                <svg className="absolute inset-0 w-full h-full" aria-hidden preserveAspectRatio="xMidYMid slice">
                  <defs>
                    <filter id="wood-grain-f">
                      <feTurbulence type="fractalNoise" baseFrequency="0.035 0.7" numOctaves="4" seed="12" result="noise" />
                      <feColorMatrix type="saturate" values="0" in="noise" result="gray" />
                      <feBlend in="SourceGraphic" in2="gray" mode="multiply" result="blended" />
                      <feComponentTransfer in="blended">
                        <feFuncR type="linear" slope="1.05" intercept="-0.04" />
                        <feFuncG type="linear" slope="0.85" intercept="0.02" />
                        <feFuncB type="linear" slope="0.55" intercept="-0.04" />
                      </feComponentTransfer>
                    </filter>
                    <filter id="wood-grain-f2">
                      <feTurbulence type="turbulence" baseFrequency="0.012 0.9" numOctaves="3" seed="7" result="noise2" />
                      <feColorMatrix type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.15  0 0 0 0 0.02  0 0 0 0.18 0" in="noise2" />
                    </filter>
                  </defs>
                  <rect width="100%" height="100%" fill="#b5722a" filter="url(#wood-grain-f)" />
                  <rect width="100%" height="100%" fill="transparent" filter="url(#wood-grain-f2)" />
                  {/* Highlight sheen */}
                  <rect width="100%" height="100%"
                    fill="url(#boardSheen)" />
                  <defs>
                    <linearGradient id="boardSheen" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%"   stopColor="#fff" stopOpacity="0.07" />
                      <stop offset="40%"  stopColor="#fff" stopOpacity="0.02" />
                      <stop offset="100%" stopColor="#000" stopOpacity="0.15" />
                    </linearGradient>
                  </defs>
                </svg>

                {/* Inner border/frame */}
                <div className="absolute inset-[6px] rounded-[3px]"
                  style={{ boxShadow: "inset 0 0 0 1.5px rgba(0,0,0,.35), inset 0 0 18px rgba(0,0,0,.25)" }}
                />

                {/* Carved grid lines — 2 vertical + 2 horizontal */}
                {/* Vertical 1 */}
                <div className="absolute top-[5%] bottom-[5%]" style={{
                  left: "calc(33.33% - 1.5px)", width: "3px",
                  background: "linear-gradient(to bottom, transparent, rgba(0,0,0,.7) 15%, rgba(0,0,0,.75) 85%, transparent)",
                  boxShadow: "1px 0 2px rgba(255,255,255,.07), -1px 0 0 rgba(0,0,0,.5)",
                }} />
                {/* Vertical 2 */}
                <div className="absolute top-[5%] bottom-[5%]" style={{
                  left: "calc(66.66% - 1.5px)", width: "3px",
                  background: "linear-gradient(to bottom, transparent, rgba(0,0,0,.7) 15%, rgba(0,0,0,.75) 85%, transparent)",
                  boxShadow: "1px 0 2px rgba(255,255,255,.07), -1px 0 0 rgba(0,0,0,.5)",
                }} />
                {/* Horizontal 1 */}
                <div className="absolute left-[5%] right-[5%]" style={{
                  top: "calc(33.33% - 1.5px)", height: "3px",
                  background: "linear-gradient(to right, transparent, rgba(0,0,0,.7) 15%, rgba(0,0,0,.75) 85%, transparent)",
                  boxShadow: "0 1px 2px rgba(255,255,255,.07), 0 -1px 0 rgba(0,0,0,.5)",
                }} />
                {/* Horizontal 2 */}
                <div className="absolute left-[5%] right-[5%]" style={{
                  top: "calc(66.66% - 1.5px)", height: "3px",
                  background: "linear-gradient(to right, transparent, rgba(0,0,0,.7) 15%, rgba(0,0,0,.75) 85%, transparent)",
                  boxShadow: "0 1px 2px rgba(255,255,255,.07), 0 -1px 0 rgba(0,0,0,.5)",
                }} />

                {/* Cells */}
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
                  {board.map((cell, i) => {
                    const isWin    = winLine?.includes(i)
                    const canClick = !cell && !result && !aiThink && !(mode === "pvc" && !xIsNext)
                    return (
                      <button
                        key={i}
                        onClick={() => handleClick(i)}
                        disabled={!canClick}
                        className={`
                          relative flex items-center justify-center
                          transition-colors duration-150
                          ${canClick ? "hover:bg-[#f5c87a]/[0.08] active:bg-[#f5c87a]/[0.14] cursor-pointer" : "cursor-default"}
                        `}
                        aria-label={cell ? `Cell ${i + 1}: ${cell}` : `Cell ${i + 1}: empty`}
                      >
                        {/* Piece with pop-in */}
                        <div
                          className="w-[64%] h-[64%]"
                          style={{
                            opacity:    revealed[i] ? 1 : 0,
                            transform:  revealed[i] ? "scale(1)" : "scale(0.2)",
                            transition: "opacity .2s ease, transform .28s cubic-bezier(.34,1.56,.64,1)",
                            filter:     isWin ? "drop-shadow(0 0 8px rgba(245,158,11,.95))" : "none",
                          }}
                        >
                          {cell === "X" && <PieceX glow={isWin} />}
                          {cell === "O" && <PieceO glow={isWin} />}
                        </div>
                        {/* Hover preview */}
                        {canClick && !cell && (
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-25 transition-opacity duration-150">
                            <div className="w-[52%] h-[52%]">
                              {xIsNext ? <PieceX /> : <PieceO />}
                            </div>
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>

                {/* Win line overlay */}
                {winLine && <WinLine line={winLine} />}

                {/* AI shimmer */}
                {aiThink && (
                  <div className="absolute inset-0 pointer-events-none rounded-[6px]"
                    style={{ background: "rgba(245,158,11,.03)", animation: "woodPulse 1s ease-in-out infinite" }}
                  />
                )}
              </div>
            </div>

            {/* Result banner */}
            {result && (
              <div
                className="w-full py-2.5 rounded-[3px] border border-[#f59e0b]/40 text-center"
                style={{
                  background: "linear-gradient(135deg, rgba(61,26,5,.85), rgba(26,10,2,.85))",
                  backdropFilter: "blur(4px)",
                  boxShadow: "0 0 24px rgba(245,158,11,.25)",
                  animation: "woodFadeUp .35s ease forwards",
                }}
              >
                <p className="text-[#f59e0b] font-bold font-serif text-base">
                  {result === "draw"
                    ? "Honourable Draw!"
                    : `${pLabel(result)} Claims Victory!`}
                </p>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-2.5 w-full">
              <button onClick={resetBoard} className="wood-action-btn flex-1">
                {result ? "Play Again" : "Reset Board"}
              </button>
              <button onClick={backToMenu} className="wood-ghost-btn flex-1">
                Main Menu
              </button>
            </div>
          </>
        )}
      </div>

      {/* Styles */}
      <style>{`
        @keyframes woodDrawLine {
          to { stroke-dashoffset: 0; }
        }
        @keyframes woodPulse {
          0%, 100% { opacity: .5; }
          50%       { opacity: 1; }
        }
        @keyframes woodFadeUp {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0);   }
        }

        .wood-mode-btn {
          display:        flex;
          align-items:    center;
          justify-content: flex-start;
          padding:        14px 20px;
          border-radius:  3px;
          border:         2px solid #b45309;
          background:     linear-gradient(135deg, #5c2d0a 0%, #3d1a05 55%, #2a1005 100%);
          cursor:         pointer;
          transition:     all .2s;
          box-shadow:     0 4px 12px rgba(0,0,0,.55), inset 0 1px 0 rgba(245,200,122,.18);
          position:       relative;
          overflow:       hidden;
        }
        .wood-mode-btn::before {
          content:    '';
          position:   absolute;
          inset:      0;
          background: linear-gradient(180deg, rgba(245,200,122,.06) 0%, transparent 50%);
          pointer-events: none;
        }
        .wood-mode-btn:hover {
          border-color: #f59e0b;
          background:   linear-gradient(135deg, #7c3d12 0%, #5c2d0a 55%, #3d1a05 100%);
          box-shadow:   0 6px 20px rgba(0,0,0,.6), 0 0 14px rgba(245,158,11,.3), inset 0 1px 0 rgba(245,200,122,.25);
          transform:    translateY(-1px);
        }
        .wood-mode-btn:active { transform: translateY(0); }

        .wood-action-btn {
          padding:      10px 16px;
          border-radius:3px;
          border:       2px solid #b45309;
          background:   linear-gradient(135deg, #5c2d0a 0%, #3d1a05 60%, #2a1005 100%);
          color:        #f5e6c0;
          font-family:  Georgia, serif;
          font-weight:  700;
          font-size:    13px;
          letter-spacing: .04em;
          cursor:       pointer;
          transition:   all .2s;
          box-shadow:   0 3px 8px rgba(0,0,0,.5), inset 0 1px 0 rgba(245,200,122,.15);
        }
        .wood-action-btn:hover {
          border-color: #f59e0b;
          box-shadow:   0 4px 14px rgba(0,0,0,.55), 0 0 10px rgba(245,158,11,.28);
          transform:    translateY(-1px);
        }
        .wood-action-btn:active { transform: translateY(0); }

        .wood-ghost-btn {
          padding:      10px 16px;
          border-radius:3px;
          border:       2px solid #6b3a1f;
          background:   transparent;
          color:        #c4934a;
          font-family:  Georgia, serif;
          font-weight:  600;
          font-size:    13px;
          letter-spacing: .04em;
          cursor:       pointer;
          transition:   all .2s;
        }
        .wood-ghost-btn:hover {
          border-color: #c4934a;
          color:        #f5e6c0;
          background:   rgba(92,45,10,.2);
        }
      `}</style>
    </main>
  )
}
