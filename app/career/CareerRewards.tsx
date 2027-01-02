"use client";

import { useState } from "react";
import type { RewardSummary } from "@/lib/career-staging/receipts";
import {
  CAREER_RANKS, DAILY_18_HOLE_BONUS, DAILY_PLAY_XP, MAX_CAREER_LEVEL,
  PREVIEW_LEVEL_THRESHOLDS, SEASON_TIERS, challengeAwardXP,
  type RewardEconomy, type RewardCategory, type SeasonProgress,
} from "@/lib/career-preview/economy";

const number = (value: number) => value.toLocaleString("en-US");
export const rewardBar = "block h-2 w-full appearance-none overflow-hidden rounded-full bg-slate-200 accent-emerald-700 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-emerald-700 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-emerald-700";
export const rewardCategory: Record<RewardCategory, string> = {
  play: "Play", weekly: "Weekly", monthly: "Monthly", seasonal: "Seasonal", milestone: "Lifetime",
};

export function CareerLevelPanel({ economy, savedXP, savedLevel, mode, rewardSummary, catalogXP=0, trainingXP=0, simulatorXP=0, legacyXP=0, pioneerXP=0 }: {
  economy: RewardEconomy; savedXP: number | null; savedLevel: number | null; mode: "sample" | "history" | "staging"; rewardSummary?: RewardSummary; catalogXP?:number;trainingXP?:number;simulatorXP?:number;legacyXP?:number;pioneerXP?:number;
}) {
  const { xp, level } = economy;
  return <section className="rg-level-panel" aria-label="Career XP and level">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-semibold text-slate-600">Career progression</h2>
      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900">{mode==="staging"?"Saved Career XP":"Preview XP"}</span>
    </div>
    <div className="mt-3 flex items-center gap-3">
      <div aria-hidden="true" className="rg-level-emblem">{level.rank.icon}</div>
      <div>
        <p className="rg-level-number">Level {level.level}</p>
        <p className="text-sm font-semibold text-emerald-800">{level.rank.title}</p>
      </div>
    </div>
    <p className="mt-4 rg-level-total">{number(rewardSummary?.xp ?? xp)} <span className="text-sm font-semibold text-slate-500">lifetime XP</span></p>
    {level.nextLevelXP !== null ? <>
      <progress className={`mt-3 ${rewardBar}`} aria-label="Progress to next level" max={level.nextLevelXP - level.levelStart} value={xp - level.levelStart} />
      <p className="mt-2 text-sm font-semibold text-slate-600">{number(level.xpToNext)} XP to Level {level.level + 1}</p>
    </> : <p className="mt-2 text-sm font-semibold text-emerald-800">Maximum Level {MAX_CAREER_LEVEL} reached · XP keeps accumulating.</p>}
    {level.nextRank && <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
      Next title: <strong>{level.nextRank.title}</strong> at Level {level.nextRank.level}
    </div>}
    <div className="mt-4 flex flex-wrap gap-3">
      <a href="#career-rewards" className="text-sm font-bold text-emerald-800 underline">XP history &amp; rewards</a>
      <a href="#season-campaign" className="text-sm font-bold text-emerald-800 underline">Season campaign</a>
    </div>
    {mode==="staging"&&pioneerXP>0&&<p className="mt-3 text-sm font-semibold text-slate-600">Includes {number(legacyXP)} carried-over XP and {number(pioneerXP)} Career Pioneer XP.</p>}
    {mode==="staging"&&trainingXP>0&&<p className="mt-3 text-sm font-semibold text-slate-600">Includes {number(trainingXP)} saved Training XP.</p>}
    {mode==="staging"&&simulatorXP>0&&<p className="mt-3 text-sm font-semibold text-slate-600">Includes {number(simulatorXP)} Simulator XP from saved daily credits.</p>}
    {mode==="staging"&&catalogXP>0&&<p className="mt-3 text-sm font-semibold text-slate-600">Includes {number(catalogXP)} XP from approved catalog contributions.</p>}
    {mode==="staging" && rewardSummary && <p className="mt-3 text-xs font-semibold text-emerald-800">{rewardSummary.xpReceipts} XP receipts · {rewardSummary.achievements} achievements · {rewardSummary.collections} seasonal rewards saved</p>}
    <p className="mt-4 text-xs leading-5 text-slate-600">{mode === "sample" ? "XP advances automatically in this fictional replay. Lifetime progress does not reset at the end of a season."
      : mode==="staging" ? "Playing, training and contribution XP use private reward receipts. Simulator XP replays the capped daily credit from active saved cards. The legacy account balance is unchanged." : `Saved account: ${savedXP === null ? "XP unavailable" : number(savedXP) + " XP"}${savedLevel === null ? "" : " · Level " + savedLevel}. The proposed economy above replays your eligible cards separately; it does not alter or add to your saved account.`}</p>
  </section>;
}

function SeasonSummary({ season, current }: { season: SeasonProgress; current: boolean }) {
  const next = SEASON_TIERS.find(tier => tier.xp > season.xp);
  const prior = season.unlocked.at(-1);
  return <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
    <div className="rg-season-hero min-w-0 p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-100">{current ? "Current season" : "Season archive"}</p>
      <h3 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{season.name} Challenge Pass</h3>
      <p className="mt-2 text-sm text-emerald-100">{season.start} – {season.end} UTC</p>
      <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-5xl font-black tabular-nums">{number(season.xp)}</p>
        <p className="font-semibold text-emerald-100">season XP</p>
      </div>
      <div className="mt-4">
        <div className="flex items-center justify-between gap-3 text-sm text-emerald-100">
          <span>Tier {season.unlocked.length} / {SEASON_TIERS.length}</span>
          <span>{next ? number(next.xp - season.xp) + " XP to next tier" : "All tiers reached"}</span>
        </div>
        <progress className="mt-2 block h-2 w-full appearance-none overflow-hidden rounded-full bg-white/20 accent-emerald-300 [&::-webkit-progress-bar]:bg-white/20 [&::-webkit-progress-value]:bg-emerald-300 [&::-moz-progress-bar]:bg-emerald-300" aria-label="Progress to next season tier" max={next ? next.xp - (prior?.xp ?? 0) : 1} value={next ? season.xp - (prior?.xp ?? 0) : 1}/>
      </div>
      <p className="mt-4 text-xs leading-5 text-emerald-100">Season XP counts recurring play and challenge rewards inside this season. It is part of your lifetime XP, not an additional payout.</p>
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <p className="font-semibold text-slate-600">{next ? current ? "Next season collectible" : "Next unearned collectible" : "Season collection complete"}</p>
      <div className="mt-5 flex items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-5xl" aria-hidden="true">{next?.icon ?? "🏆"}</div>
        <div>
          <p className="text-sm font-semibold text-emerald-800">{next ? "Tier " + next.tier : "Tier " + SEASON_TIERS.length}</p>
          <p className="mt-1 text-2xl font-extrabold">{next?.name ?? "Season Finisher"}</p>
          <p className="mt-1 text-sm text-slate-600">{next ? number(next.xp) + " season XP" : "All ten collectibles unlocked in preview"}</p>
        </div>
      </div>
      <p className="mt-5 text-sm leading-6 text-slate-600">Cosmetic career collectibles only. Your lifetime XP and career title remain when the calendar moves to the next season.</p>
    </div>
  </div>;
}

export function SeasonCampaign({ economy }: { economy: RewardEconomy }) {
  const [selectedKey, setSelectedKey] = useState("");
  const selected = economy.seasons.find(season => season.key === selectedKey) ?? economy.currentSeason;
  const current = selected.key === economy.currentSeason.key;
  return <section id="season-campaign" className="mt-8 scroll-mt-6" aria-label="Season campaign">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight">Round XP reward track</h2>
        <p className="mt-1 text-sm text-slate-600">Quarterly collectibles from round-based Career XP. Separate from Road to Spring and participation points.</p>
      </div>
      <label className="text-sm font-semibold">Season
        <select className="ml-2 max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" value={selected.key} onChange={event => setSelectedKey(event.target.value)}>
          {economy.seasons.map(season => <option key={season.key} value={season.key}>{season.name}{season.key === economy.currentSeason.key ? " (current)" : ""}</option>)}
        </select>
      </label>
    </div>
    <SeasonSummary season={selected} current={current} />
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-bold">Season reward track</h3>
        <span className="text-sm font-semibold text-emerald-800">{selected.unlocked.length} of {SEASON_TIERS.length} unlocked</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {SEASON_TIERS.map(tier => {
          const unlocked = selected.xp >= tier.xp;
          const isNext = !unlocked && tier.tier === selected.unlocked.length + 1;
          return <div key={tier.tier} className={`rg-tier-card flex min-w-0 flex-col items-center rounded-xl border p-3 text-center ${unlocked ? "border-emerald-200 bg-emerald-50" : isNext ? "border-emerald-600 bg-white ring-1 ring-emerald-600" : "border-slate-200 bg-slate-50"}`}>
            <p className="text-xs font-semibold text-slate-600">Tier {tier.tier}</p>
            <span className={`mt-2 text-3xl ${unlocked || isNext ? "" : "grayscale opacity-60"}`} aria-hidden="true">{tier.icon}</span>
            <p className="mt-2 text-sm font-bold">{tier.name}</p>
            <p className="mt-1 text-xs tabular-nums text-slate-600">{number(tier.xp)} XP</p>
            <p className={`mt-auto pt-2 text-xs font-semibold ${unlocked || isNext ? "text-emerald-800" : "text-slate-500"}`}>{unlocked ? "✓ Unlocked" : isNext && current ? "Up next" : "Not reached"}</p>
          </div>;
        })}
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">Unlocks are automatic in this replay and add no extra XP. Previous seasons remain available for review; no money, prizes or membership benefits are awarded.</p>
    </div>
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-bold">Season missions</h3>
        <span className="text-sm font-semibold text-emerald-800">{selected.goals.filter(goal => goal.current >= goal.target).length}/{selected.goals.length} complete</span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {selected.goals.map(goal => {
          const done = goal.current >= goal.target;
          return <div key={goal.key} className={`min-w-0 rounded-xl border p-4 ${done ? "border-emerald-200 bg-emerald-50" : "border-slate-200"}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h4 className="font-bold">{goal.title}</h4>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900">+{number(challengeAwardXP(goal.key))} XP</span>
            </div>
            <p className="mt-2 text-sm text-slate-600">{goal.description}</p>
            <progress className={`mt-3 ${rewardBar}`} max={goal.target} value={Math.min(goal.target, goal.current)} aria-label={goal.title + " progress"} />
            <p className="mt-2 flex flex-wrap justify-between gap-2 text-xs font-semibold text-slate-600">
              <span>{Math.min(goal.current, goal.target)} / {goal.target} {goal.unit}</span>
              <span className={done ? "text-emerald-800" : ""}>{done ? "✓ Reward included" : current ? "In progress" : "Period ended"}</span>
            </p>
          </div>;
        })}
      </div>
    </div>
  </section>;
}

export function RewardCollection({ economy, openResult, saved = false, catalogXP=0, trainingXP=0, simulatorXP=0, legacyXP=0, pioneerXP=0 }: { economy: RewardEconomy; saved?: boolean; catalogXP?:number; trainingXP?:number;simulatorXP?:number;legacyXP?:number;pioneerXP?:number; openResult: (id: string) => void }) {
  const [visible, setVisible] = useState(12);
  const grouped = (Object.keys(rewardCategory) as RewardCategory[]).map(key => ({
    key, label: rewardCategory[key], xp: economy.ledger.filter(item => item.category === key).reduce((sum, item) => sum + item.xp, 0),
  }));
  return <section id="career-rewards" className="mt-8 scroll-mt-6" aria-label="Career rewards and XP history">
    <h2 className="text-2xl font-extrabold">Career rewards</h2>
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h3 className="text-xl font-bold">Career title roadmap</h3>
      <p className="mt-1 text-sm text-slate-600">100 levels of lifetime participation, separate from skill divisions and sanctioned results.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {CAREER_RANKS.map(rank => {
          const earned = economy.level.level >= rank.level;
          const active = economy.level.rank.level === rank.level;
          return <div key={rank.level} className={`rounded-xl border p-3 text-center ${active ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600" : earned ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-slate-50"}`}>
            <p className="text-3xl" aria-hidden="true">{rank.icon}</p>
            <p className="mt-2 text-sm font-bold">{rank.title}</p>
            <p className="mt-1 text-xs text-slate-600">Level {rank.level} · {number(PREVIEW_LEVEL_THRESHOLDS[rank.level - 1])} XP</p>
            <p className="mt-2 text-xs font-semibold text-emerald-800">{active ? "Current title" : earned ? "✓ Unlocked" : "Not reached"}</p>
          </div>;
        })}
      </div>
    </div>
    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
      <a href="#career-achievements" className="font-bold text-emerald-900 underline">View your complete achievement collection</a>
      <p className="mt-1 text-sm text-slate-600">Lifetime milestone badges and newly discovered cosmetic awards are together in the gallery.</p>
    </div>
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h3 className="text-xl font-bold">XP history</h3>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {grouped.map(item => <div key={item.key} className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-600">{item.label}</p>
          <p className="mt-1 text-lg font-extrabold tabular-nums">{number(item.xp)} <span className="text-xs text-slate-500">XP</span></p>
        </div>)}
      </div>
      {saved&&pioneerXP>0&&<div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"><strong>{number(legacyXP)} carried-over XP + {number(pioneerXP)} Career Pioneer XP</strong> · One-time opening balance, separate from playing rewards.</div>}
      {saved&&<div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"><strong>{number(simulatorXP)} Simulator XP</strong> · <a href="#simulator-history" className="font-bold underline">Saved simulator credits</a></div>}
      {saved&&<div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"><strong>{number(trainingXP)} Training XP</strong> · <a href="#training-history" className="font-bold underline">Practice history</a></div>}
      {saved&&<div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"><strong>{number(catalogXP)} contribution XP</strong> · <a href="#course-catalog" className="font-bold underline">Reviewed catalog entries</a></div>}
      {economy.ledger.length ? <details className="mt-4 rounded-lg border border-slate-200 p-4">
        <summary className="cursor-pointer font-semibold text-emerald-800">View reward entries ({economy.ledger.length})</summary>
        <div className="mt-3 space-y-2">
          {economy.ledger.slice(-visible).reverse().map(award => <div key={award.key} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 py-2">
            <div className="min-w-0">
              <button type="button" className="break-words text-left text-sm font-bold text-slate-800 underline decoration-slate-300 underline-offset-2" onClick={() => openResult(award.roundId)}>{award.title}</button>
              <p className="mt-1 text-xs text-slate-500">{award.playedAt} · {rewardCategory[award.category]}</p>
            </div>
            <span className="text-sm font-bold tabular-nums text-emerald-800">+{number(award.xp)} XP</span>
          </div>)}
        </div>
        {visible < economy.ledger.length && <button type="button" className="mt-3 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold" onClick={() => setVisible(count => count + 12)}>Show more reward entries</button>}
      </details> : <p className="mt-4 text-sm text-slate-600">{saved?"No scorecard XP yet.":"No preview XP yet."} Every eligible playing day can start your progression.</p>}
      <details className="mt-4 rounded-lg border border-slate-200 p-4 text-sm text-slate-600">
        <summary className="cursor-pointer font-semibold text-emerald-800">{saved?"How Career XP works":"How preview XP works"}</summary>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>{DAILY_PLAY_XP} XP for one eligible playing date; an eligible 18-hole card adds at most {DAILY_18_HOLE_BONUS} XP for that date.</li>
          <li>Weekly, monthly and seasonal challenges earn their listed XP once per calendar period. One-time career milestones are funded separately.</li>
          <li>Starting a new season never removes lifetime XP. Lifetime milestone bonuses do not count toward seasonal tiers.</li>
          <li>No missed-day penalty, random rewards or purchases. Records and rewards replay if eligible cards are corrected or removed.</li>
        </ul>
      </details>
    </div>
  </section>;
}
