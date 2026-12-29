import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { articlePath } from "@/lib/articles/catalog";
import { listPublicArticles, editorialImageUrl } from "@/lib/articles/sanity";
import { editorialPillars, getEditorialPillar } from "@/lib/articles/pillars";

export const metadata: Metadata = {
  title: "Golf Guides, Tips & Equipment | Ranked Golf",
  description: "Golf scoring, practice, simulator golf, equipment, course guides and competitive golf. Find practical advice and free calculators for your next round.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ pillar?: string }> }) {
  const selected = getEditorialPillar((await searchParams).pillar);
  const articles = await listPublicArticles();
  const shown = selected ? articles.filter(article => article.pillar === selected.slug) : articles;
  return (
    <main className="bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-6xl px-6 py-12 sm:py-20">
        <header className="max-w-3xl">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Golf guides for a better next round.</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            Improve your game, explore simulator golf, choose equipment with confidence and build your golf career.
          </p>
          <Link href="/tools" className="mt-5 inline-block font-semibold text-emerald-800 underline underline-offset-4">
            Explore free golf calculators
          </Link>
        </header>
        <nav aria-label="Editorial topics" className="mt-9 flex flex-wrap gap-2">
          {[{ slug: "", title: "All guides" }, ...editorialPillars].map(pillar => (
            <Link key={pillar.slug} href={pillar.slug ? `/blog?pillar=${pillar.slug}` : "/blog"}
              aria-current={(selected?.slug || "") === pillar.slug ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${(selected?.slug || "") === pillar.slug ? "border-emerald-900 bg-emerald-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-emerald-700"}`}>
              {pillar.title}
            </Link>
          ))}
        </nav>
        <section aria-label={selected?.title || "Latest golf guides"} className="mt-8">
          <h2 className="text-2xl font-bold tracking-tight">{selected?.title || "Latest guides"}</h2>
          {selected && <p className="mt-2 text-slate-600">{selected.description}</p>}
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map(article => (
              <Link key={article.slug} href={articlePath(article.slug)}
                className="overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:border-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-700">
                {article.coverImage && (
                  <Image unoptimized src={editorialImageUrl(article.coverImage.url, 800)} alt={article.coverImage.alt} width={800} height={450} className="aspect-video w-full object-cover" />
                )}
                <div className="p-6">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">{article.category}</p>
                  <h3 className="mt-3 text-xl font-bold tracking-tight">{article.title}</h3>
                  <p className="mt-3 leading-7 text-slate-600">{article.description}</p>
                  <p className="mt-5 font-semibold text-emerald-800">Read guide →</p>
                </div>
              </Link>
            ))}
          </div>
          {!shown.length && <p className="mt-5 text-slate-600">New guides are in preparation.</p>}
        </section>
      </div>
    </main>
  );
}
