import test from 'node:test';
import assert from 'node:assert/strict';
import { listArticles, getArticle, articlePath } from '../lib/articles/catalog.ts';
import { golfTools } from '../lib/tools/catalog.ts';

test('article catalog contains valid unique slugs, links, metadata and substantive content', () => {
  const articles = listArticles();
  assert.ok(articles.length);
  assert.equal(new Set(articles.map(article => article.slug)).size, articles.length);
  for (const article of articles) {
    assert.match(article.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(article.title && article.description && article.author && article.category);
    assert.equal(new Date(article.updatedAt).toISOString().slice(0, 10), article.updatedAt);
    assert.ok(article.sections.length >= 3);
    assert.ok(golfTools.some(tool => tool.slug === article.tool.slug));
    assert.equal(getArticle(article.slug), article);
    assert.equal(articlePath(article.slug), '/blog/' + article.slug);
    assert.notEqual(article.status, 'draft');
    for (const source of article.sources) assert.equal(new URL(source.url).protocol, 'https:');
  }
  assert.equal(getArticle('does-not-exist'), undefined);
});

test('all proposed par-72 scoring budgets add to 18 holes and 89 strokes', () => {
  for (const [pars, bogeys, doubles] of [[1,17,0],[4,11,3],[6,7,5]]) {
    assert.equal(pars + bogeys + doubles, 18);
    assert.equal(72 + bogeys + 2*doubles, 89);
  }
});
