import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { articlePath } from "@/lib/articles/catalog";
import { getPublicArticle, editorialImageUrl } from "@/lib/articles/sanity";
import { siteOrigin } from "@/lib/tools/site";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await getPublicArticle((await params).slug);
  if (!article) notFound();
  return {
    title: `${article.seoTitle || article.title} | Ranked Golf`,
    description: article.seoDescription || article.description,
    alternates: { canonical: articlePath(article.slug) },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.description,
      url: siteOrigin + articlePath(article.slug),
      modifiedTime: article.updatedAt,
      publishedTime: article.publishedAt,
      images: article.coverImage ? [{ url: article.coverImage.url, alt: article.coverImage.alt }] : undefined,
      authors: [article.author],
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const article = await getPublicArticle((await params).slug);
  if (!article) notFound();

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    mainEntityOfPage: siteOrigin + articlePath(article.slug),
    dateModified: article.updatedAt,
    datePublished: article.publishedAt,
    image: article.coverImage?.url,
    author: { "@type": "Organization", name: article.author },
    publisher: { "@type": "Organization", name: "Ranked Golf", url: siteOrigin },
  };

  return (
    <main className="bg-slate-50 text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <div className="mx-auto max-w-5xl px-6 py-12 sm:py-16">
        <Link href="/blog" className="text-sm font-semibold text-emerald-800">← Golf guides</Link>
        <article className="mt-7 max-w-3xl">
          <header>
            <Link href={`/blog?pillar=${article.pillar}`} className="text-sm font-semibold text-emerald-800">{article.category}</Link>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{article.title}</h1>
            <p className="mt-5 text-lg leading-8 text-slate-600">{article.description}</p>
            <p className="mt-5 text-sm text-slate-600">
              {article.author} · Updated{" "}
              <time dateTime={article.updatedAt}>
                {new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(article.updatedAt))}
              </time>
            </p>
          </header>
          {article.coverImage && (
            <Image unoptimized src={editorialImageUrl(article.coverImage.url, 1200)} alt={article.coverImage.alt} width={1200} height={675} className="mt-8 aspect-video w-full rounded-2xl object-cover" />
          )}
          {article.disclosure && <p className="mt-6 rounded-xl border bg-white p-4 text-sm text-slate-600">{article.disclosure}</p>}
          <div className="mt-10 space-y-9">
            {article.sections.map(section => (
              <section key={section.heading}>
                <h2 className="text-2xl font-bold tracking-tight">{section.heading}</h2>
                {section.paragraphs.map(paragraph => (
                  <p key={paragraph} className="mt-4 leading-8 text-slate-700">{paragraph}</p>
                ))}
                {!!section.bullets?.length && (
                  <ul className="mt-4 list-disc space-y-2 pl-6 leading-7 text-slate-700">
                    {section.bullets.map(bullet => <li key={bullet}>{bullet}</li>)}
                  </ul>
                )}
              </section>
            ))}
          </div>
          {article.sources.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-bold">Sources</h2>
              <ul className="mt-3 list-disc space-y-2 pl-6">
                {article.sources.map(source => (
                  <li key={source.url}><a className="text-emerald-800 underline" href={source.url}>{source.title}</a></li>
                ))}
              </ul>
            </section>
          )}
          {article.tool && <section className="mt-10 rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
            <h2 className="text-2xl font-bold">{article.tool.title}</h2>
            <p className="mt-3 leading-7 text-slate-700">{article.tool.description}</p>
            <Link href={`/tools/${article.tool.slug}`} className="mt-5 inline-flex rounded-xl bg-emerald-800 px-5 py-3 font-semibold text-white">
              Open free calculator
            </Link>
          </section>}
          <section className="mt-8 rounded-2xl border bg-white p-6">
            <h2 className="text-2xl font-bold">Make your next round count.</h2>
            <p className="mt-3 leading-7 text-slate-700">Start a Ranked Golf career, record rounds and track your progress over time.</p>
            <Link href={`/signup?source=blog-${article.slug}`} className="mt-5 inline-flex rounded-xl bg-black px-5 py-3 font-semibold text-white">
              Create an account
            </Link>
          </section>
        </article>
      </div>
    </main>
  );
}
