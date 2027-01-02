"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

function Dropdown({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string }[];
}) {
  return (
    <div className="group relative">
      <button className="transition hover:text-green-700">{label} ▾</button>

      <div className="invisible absolute left-0 top-full z-50 min-w-48 rounded-xl border bg-white p-2 opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="block rounded-lg px-3 py-2 text-sm hover:bg-zinc-100 hover:text-green-700"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

function NotificationsLink({
  unreadNotifications,
  onClick,
}: {
  unreadNotifications: number;
  onClick?: () => void;
}) {
  return (
    <Link
      href="/notifications"
      onClick={onClick}
      className="flex items-center gap-1 transition hover:text-green-700"
    >
      <span>🔔</span>

      {unreadNotifications > 0 && (
        <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
          {unreadNotifications}
        </span>
      )}
    </Link>
  );
}

export default function Navbar({careerEnabled=false,archiveEnabled=false}:{careerEnabled?:boolean;archiveEnabled?:boolean}) {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    const supabase = createClient();

    async function loadUnreadNotifications(userId: string) {
      const { count } = await supabase
        .from("notifications")
        .select("*", {
          count: "exact",
          head: true,
        })
        .eq("user_id", userId)
        .eq("is_read", false);

      setUnreadNotifications(count || 0);
    }

    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      setUser(user);
      setLoadingUser(false);

      if (user && !archiveEnabled) {
        await loadUnreadNotifications(user.id);
      } else {
        setUnreadNotifications(0);
      }
    }

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user ?? null;

      setUser(sessionUser);
      setLoadingUser(false);

      if (sessionUser && !archiveEnabled) {
        loadUnreadNotifications(sessionUser.id);
      } else {
        setUnreadNotifications(0);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [archiveEnabled]);

  if(archiveEnabled){
    const links=[
      {href:"/career",label:"Career Mode"},
      {href:"/career/leaderboard",label:"Career Leaderboards"},
      {href:"/career/launch",label:"Membership"},
      {href:"/tools",label:"Free Golf Tools"},
      {href:"/blog",label:"Golf Guides"},
      {href:"/leaderboard?season=all",label:"Historical rankings"},
      {href:"/xp-leaderboard",label:"Historical XP"},
    ];
    return <nav className="border-b bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
      <Link href="/" className="text-xl font-extrabold leading-tight">Ranked Golf</Link>
      <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="rounded-lg border px-3 py-2 text-sm lg:hidden">Menu</button>
      <div className="hidden flex-wrap items-center gap-4 text-sm lg:flex">{links.map(item=><Link key={item.href} href={item.href} className={item.href==="/career"?"font-bold text-green-700":"hover:text-green-700"}>{item.label}</Link>)}</div>
      {!loadingUser&&(user?<form action="/logout" method="post"><button className="font-semibold text-green-700">Log out</button></form>:<Link href="/career">Sign in</Link>)}
    </div>{open&&<div className="flex flex-col gap-3 border-t p-5 text-sm lg:hidden">{links.map(item=><Link key={item.href} href={item.href} onClick={()=>setOpen(false)}>{item.label}</Link>)}{!loadingUser&&(user?<form action="/logout" method="post"><button className="font-semibold text-green-700">Log out</button></form>:<Link href="/career">Sign in</Link>)}</div>}</nav>;
  }

  const rankingsItems = [
    { href: "/leaderboard", label: "Ranked Golf World Leaderboard" },
    { href: "/ranking-system", label: "Ranking System" },
    { href: "/xp-leaderboard", label: "XP Rankings" },
    { href: "/xp-rules", label: "XP Rules" },
  ];

  const playItems = [
    { href: "/submit-round", label: "Submit Round" },
    { href: "/submit-practice", label: "Submit Practice" },
    { href: "/verify-rounds", label: "Verify Rounds" },
    { href: "/events", label: "Events" },
    { href: "/courses", label: "Courses" },
    { href: "/courses-played", label: "Golf Map" },
    { href: "/tools", label: "Free Golf Tools" },
    { href: "/blog", label: "Golf Guides" },
  ];

  const communityItems = [
    { href: "/players", label: "Players" },
    { href: "/feed", label: "Activity Feed" },
  ];

  const campaignItems = [
    { href: "/campaign", label: "Challenge Pass" },
    { href: "/achievements", label: "Achievements" },
    { href: "/practice", label: "Practice Log" },
  ];

  return (
    <nav className="border-b bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-xl font-extrabold leading-tight">
          Ranked
          <br />
          Golf
        </Link>

        <button
          onClick={() => setOpen(!open)}
          className="cursor-pointer rounded border px-3 py-1 text-sm md:hidden"
        >
          Menu
        </button>

        <div className="hidden items-center gap-6 text-sm md:flex">
   <Link
  href="/how-it-works"
  className="rounded-xl border border-green-700 px-4 py-2 font-semibold text-green-700 transition hover:bg-green-700 hover:text-white"
>
  How it works 
</Link>

          {careerEnabled&&<Link href="/career" className="font-semibold text-green-700">Career Mode</Link>}
          <Link href="/dashboard" className="transition hover:text-green-700">
            Dashboard
          </Link>

          <Dropdown label="Rankings" items={rankingsItems} />
          <Dropdown label="Play" items={playItems} />
          <Dropdown label="Community" items={communityItems} />
          <Dropdown label="Campaign" items={campaignItems} />

          <Link href="/pricing" className="transition hover:text-green-700">
            Membership
          </Link>

          {!loadingUser && user && (
            <NotificationsLink unreadNotifications={unreadNotifications} />
          )}

          {!loadingUser && user && (
            <Link
              href="/submit-round"
              className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white transition hover:bg-green-600"
            >
              Submit Round
            </Link>
          )}

          {!loadingUser && user ? (
            <Dropdown
              label="Account"
              items={[
                { href: "/dashboard", label: "My Dashboard" },
                { href: "/pricing", label: "Membership" },
                { href: "/logout", label: "Log Out" },
              ]}
            />
          ) : !loadingUser ? (
            <>
              <Link href="/login" className="transition hover:text-green-700">
                Login
              </Link>

              <Link
                href="/signup"
                className="rounded-xl bg-black px-4 py-2 font-semibold text-white transition hover:bg-green-700"
              >
                Sign Up
              </Link>
            </>
          ) : null}
        </div>
      </div>

      {open && (
        <div className="flex flex-col gap-3 border-t bg-white px-6 py-4 text-sm md:hidden">
          <Link
  href="/how-it-works"
  onClick={() => setOpen(false)}
  className="hover:text-green-700"
>
  How It Works
</Link>
          
          {careerEnabled&&<Link href="/career" onClick={()=>setOpen(false)} className="font-semibold text-green-700">Career Mode</Link>}
          <Link
            href="/dashboard"
            onClick={() => setOpen(false)}
            className="hover:text-green-700"
          >
            Dashboard
          </Link>

          <div className="border-t pt-3 font-semibold">Rankings</div>
          {rankingsItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="pl-3 hover:text-green-700"
            >
              {item.label}
            </Link>
          ))}

          <div className="border-t pt-3 font-semibold">Play</div>
          {playItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="pl-3 hover:text-green-700"
            >
              {item.label}
            </Link>
          ))}

          <div className="border-t pt-3 font-semibold">Community</div>
          {communityItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="pl-3 hover:text-green-700"
            >
              {item.label}
            </Link>
          ))}

          <div className="border-t pt-3 font-semibold">Campaign</div>
          {campaignItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="pl-3 hover:text-green-700"
            >
              {item.label}
            </Link>
          ))}

          <Link
            href="/pricing"
            onClick={() => setOpen(false)}
            className="border-t pt-3 hover:text-green-700"
          >
            Membership
          </Link>

          {!loadingUser && user && (
            <>
              <NotificationsLink
                unreadNotifications={unreadNotifications}
                onClick={() => setOpen(false)}
              />

              <Link
                href="/submit-round"
                onClick={() => setOpen(false)}
                className="rounded-xl bg-green-700 px-4 py-2 text-center font-semibold text-white"
              >
                Submit Round
              </Link>
            </>
          )}

          {!loadingUser && user ? (
            <>
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="hover:text-green-700"
              >
                My Dashboard
              </Link>

              <Link
                href="/logout"
                onClick={() => setOpen(false)}
                className="rounded-xl border px-4 py-2 text-center font-semibold"
              >
                Log Out
              </Link>
            </>
          ) : !loadingUser ? (
            <>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="hover:text-green-700"
              >
                Login
              </Link>

              <Link
                href="/signup"
                onClick={() => setOpen(false)}
                className="rounded-xl bg-black px-4 py-2 text-center font-semibold text-white"
              >
                Sign Up
              </Link>
            </>
          ) : null}
        </div>
      )}
    </nav>
  );
}
