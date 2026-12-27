import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { validateOutput } from "newsmlg2";

const POSTS_DIR = "src/pages/blog";
const OUT_DIR = "dist/news-data";
const BASE_URL = "https://www.unidpp.org";
const DATED_POST_RE = /^(\d{4}-\d{2}-\d{2})-(.+)\.(md|adoc)$/;

function walkFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function getDatedPosts() {
  return readdirSync(POSTS_DIR)
    .filter((name) => DATED_POST_RE.test(name))
    .sort()
    .map((name) => {
      const [, date, slug] = name.match(DATED_POST_RE);
      return { name, id: `${date}-${slug}` };
    });
}

describe("NewsML-G2 spoke emission", () => {
  it("builds the site and emits a valid, deterministic NewsML-G2 feed", () => {
    execFileSync("npm", ["run", "build"], { stdio: "inherit" });

    // 1. validateOutput returns []
    assert.deepStrictEqual(validateOutput(OUT_DIR), []);

    // 2. One article package per dated post, and one NewsItem per post in newsml.xml
    const posts = getDatedPosts();
    assert.ok(posts.length >= 1, "expected at least one dated post in src/pages/blog");

    const articlesDir = join(OUT_DIR, "articles");
    const emittedPackages = readdirSync(articlesDir).sort();
    assert.deepStrictEqual(
      emittedPackages,
      posts.map((p) => p.id),
    );

    for (const post of posts) {
      assert.ok(existsSync(join(articlesDir, post.id, "newsml.xml")));
      assert.ok(existsSync(join(articlesDir, post.id, "body.md")));
    }

    const feedXml = readFileSync(join(OUT_DIR, "newsml.xml"), "utf8");
    const newsItems = feedXml.match(/<newsItem\b/g) ?? [];
    assert.strictEqual(newsItems.length, posts.length);

    // 3. Every canonical equals https://www.unidpp.org/blog/<date>-<slug>/
    //    (the page's final URL, trailing slash included) and the matching
    //    page dist/blog/<date>-<slug>/index.html exists
    const canonicals = [...feedXml.matchAll(/<link\s+rel="irel:canonical"\s+href="([^"]+)"/g)].map(
      (m) => m[1],
    );
    const expectedCanonicals = posts.map((p) => `${BASE_URL}/blog/${p.id}/`);
    assert.deepStrictEqual(canonicals.slice().sort(), expectedCanonicals.slice().sort());

    for (const post of posts) {
      assert.ok(
        existsSync(join("dist", "blog", post.id, "index.html")),
        `missing built page dist/blog/${post.id}/index.html`,
      );
    }

    // 4. The listing page /blog is built and links every post
    const blogIndexPath = join("dist", "blog", "index.html");
    assert.ok(existsSync(blogIndexPath), "missing built listing page dist/blog/index.html");
    const blogIndexHtml = readFileSync(blogIndexPath, "utf8");
    for (const post of posts) {
      assert.ok(
        blogIndexHtml.includes(`/blog/${post.id}/`),
        `listing page dist/blog/index.html does not link /blog/${post.id}/`,
      );
    }

    // 5. Re-emitting produces byte-identical output (determinism)
    const beforeFiles = walkFiles(OUT_DIR);
    const beforeBytes = new Map(beforeFiles.map((f) => [f, readFileSync(f)]));

    execFileSync("node", ["scripts/emit-newsml.mjs"], { stdio: "inherit" });

    const afterFiles = walkFiles(OUT_DIR);
    assert.deepStrictEqual(afterFiles, beforeFiles);
    for (const f of afterFiles) {
      assert.strictEqual(
        Buffer.compare(beforeBytes.get(f), readFileSync(f)),
        0,
        `non-deterministic output in ${f}`,
      );
    }

    // 6. Acceptance criteria for issue #9: no internal feed-stub post; headline & /blog show product launch content
    assert.ok(!existsSync(join(POSTS_DIR, "2026-12-09-newsmlg2-feed.md")));
    assert.ok(!existsSync(join("dist", "blog", "2026-12-09-newsmlg2-feed")));
    assert.ok(!existsSync(join(articlesDir, "2026-12-09-newsmlg2-feed")));
    assert.ok(!feedXml.includes("newsmlg2-feed"));

    const headlineMatch = feedXml.match(/<headline>([^<]+)<\/headline>/);
    assert.ok(headlineMatch, "expected a <headline> element in newsml.xml");
    assert.ok(
      !/newsml-?g2|joins|network-membership/i.test(headlineMatch[1]),
      `feed headline must not be an internal network-membership post: ${headlineMatch[1]}`,
    );
    assert.ok(headlineMatch[1].includes("UniDPP"));
    assert.ok(blogIndexHtml.includes(headlineMatch[1]));
    assert.ok(!blogIndexHtml.includes("No posts yet."));
  });
});
