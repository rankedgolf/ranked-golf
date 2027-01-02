"use client";

import { useEffect, useRef, useState } from "react";
import { ratingLabel, scoreToPar, shareSummary, type ShareCardData } from "@/lib/career-preview/social";

const buttonClass = "rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-emerald-900 hover:border-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-700";
const primaryClass = "rounded-lg bg-emerald-800 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

// A single local canvas renders the preview and the exact exported PNG. There
// is no third-party image service, upload or remote font dependency.
export function drawShareCard(canvas: HTMLCanvasElement, card: ShareCardData) {
  canvas.width = 1080;
  canvas.height = 1080;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  const ctx: CanvasRenderingContext2D = context;
  const bg = ctx.createLinearGradient(0, 0, 1080, 1080);
  bg.addColorStop(0, "#153a2f"); bg.addColorStop(1, "#08271e");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1080, 1080);
  ctx.fillStyle = "#bce3c9"; ctx.fillRect(64, 64, 8, 98);
  // fit text to the available field and truncate only if still too long.
  function line(text: string, x: number, y: number, size: number, color = "#fff", weight = 600, maxWidth = 950, minSize = Math.min(size, 28)) {
    ctx.fillStyle = color;
    ctx.textBaseline = "alphabetic";
    let fontSize = size;
    const font = () => { ctx.font = weight + " " + fontSize + "px Arial, sans-serif"; };
    font();
    while (ctx.measureText(text).width > maxWidth && fontSize > minSize) { fontSize -= 1; font(); }
    if (ctx.measureText(text).width > maxWidth) {
      const chars = Array.from(text);
      while (chars.length && ctx.measureText(chars.join("") + "…").width > maxWidth) chars.pop();
      text = chars.join("") + "…";
    }
    ctx.fillText(text, x, y);
  }
  line("RANKED GOLF", 94, 106, 40, "#fff", 800);
  line("CAREER MODE  /  FICTIONAL PREVIEW", 94, 151, 25, "#bce3c9", 700);
  line(card.personalBest ? "NEW PERSONAL BEST" : "ROUND COMPLETE", 64, 235, 30, "#e8d59a", 800);
  line(card.golfer, 64, 299, 52, "#fff", 800);
  line(card.course, 64, 349, 34, "#d8e9df");
  line(card.date + "  ·  " + card.tee + "  ·  " + card.holes + " holes", 64, 393, 28, "#bce3c9");
  ctx.fillStyle = "#ffffff1a"; ctx.fillRect(64, 431, 952, 294);
  line(card.roundRating === null ? "9-HOLE SCORECARD" : "ROUND RATING", 96, 490, 26, "#bce3c9", 800);
  line(card.roundRating === null ? String(card.score) : ratingLabel(card.roundRating), 92, 649, 150, "#fff", 800, 492, 64);
  ctx.fillStyle = "#a6c5b44a"; ctx.fillRect(575, 475, 2, 208);
  line(card.roundRating === null ? "SCORE TO PAR" : "GROSS SCORE", 613, 497, 24, "#bce3c9", 700, 365);
  line(card.roundRating === null ? scoreToPar(card.toPar) : String(card.score), 613, 573, 65, "#fff", 800, 365);
  line(card.roundRating === null ? "No 18-hole rating" : scoreToPar(card.toPar) + " to par", 613, 632, 29, "#bce3c9", 600, 365);
  line("COURSE RATING  " + card.courseRating.toFixed(1) + "    /    SLOPE  " + card.slope, 64, 783, 29, "#d8e9df", 700);
  line("CAREER RATING", 64, 850, 26, "#bce3c9", 700);
  line(ratingLabel(card.careerRating), 64, 930, 65, "#fff", 800);
  line(card.careerRating === null ? "Not rated yet" : card.ratingStatus + " estimate" + (card.holes === 9 ? " · unchanged" : ""), 350, 918, 30, "#bce3c9", 600, 660);
  ctx.fillStyle = "#a6c5b44a"; ctx.fillRect(64, 966, 952, 2);
  line("DEMO ONLY  ·  INDEPENDENT RANKED GOLF ESTIMATE", 64, 1009, 24, "#bce3c9", 700);
  line("Not an official handicap or tournament ranking.", 64, 1044, 24, "#bce3c9", 600);
}

export default function ShareRoundCard({ card, published, onPublish, onCommunity }: {
  card: ShareCardData; published: boolean; onPublish: () => void; onCommunity: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  useEffect(() => {
    if (!canvasRef.current) return;
    try { drawShareCard(canvasRef.current, card); }
    catch { /* The accessible text summary and copy option still work. */ }
  }, [card]);

  function downloadCard() {
    try {
      const canvas = canvasRef.current;
      if (!canvas) throw new Error("Canvas unavailable");
      drawShareCard(canvas, card);
      canvas.toBlob(blob => {
        if (!blob) { setMessage("PNG export unavailable. You can still copy the result."); return; }
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.download = "ranked-golf-demo-round-" + card.date + ".png";
        anchor.href = url;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setMessage("Round card download started.");
      }, "image/png");
    } catch { setMessage("PNG export unavailable. You can still copy the result."); }
  }

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(shareSummary(card));
      setMessage("Result copied.");
    } catch {
      setManualCopy(true);
      setMessage("Select and copy the text below.");
    }
  }

  return <section id="share-round" className="mt-6 scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" aria-label="Share your round">
    <h2 className="text-2xl font-extrabold">Share your round</h2>
    <p className="mt-2 text-sm leading-6 text-slate-600">Celebrate a round or a personal best. Create a downloadable demo card, copy the result, or choose to publish it in the fictional community below.</p>
    <div className="mt-5 grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <canvas ref={canvasRef} aria-label={shareSummary(card)} role="img" className="aspect-square w-full rounded-xl bg-[#11372b] shadow-sm" />
      <div className="min-w-0 space-y-3">
        <button type="button" onClick={downloadCard} className={primaryClass + " w-full"}>Download PNG card</button>
        <button type="button" onClick={copyResult} className={buttonClass + " w-full"}>Copy round summary</button>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <h3 className="font-bold text-emerald-900">Community post</h3>
          <p className="mt-2 text-sm text-slate-700">{published ? "This round appears in your local demo feed." : "Nothing is posted unless you choose to share."}</p>
          <button type="button" onClick={onPublish} className={buttonClass + " mt-3 w-full"}>{published ? "Remove from demo feed" : card.personalBest ? "Share personal best to demo feed" : "Share round to demo feed"}</button>
          {published && <button type="button" onClick={onCommunity} className={primaryClass + " mt-2 w-full"}>View demo community</button>}
        </div>
        <p className="text-xs leading-5 text-slate-500">Fictional preview only. No live account details, external posts or official rankings are included.</p>
        {message && <p className="text-sm font-semibold text-emerald-900" role="status">{message}</p>}
        {manualCopy && <textarea aria-label="Round summary to copy" readOnly className="h-36 w-full rounded-lg border border-slate-300 p-2 text-sm" value={shareSummary(card)} onFocus={e => e.target.select()} />}
      </div>
    </div>
  </section>;
}
