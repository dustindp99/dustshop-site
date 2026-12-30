import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { checkLinks } from "./check-links.mjs";

function check(t, files) {
  const root = mkdtempSync(join(tmpdir(), "check-links-"));
  t.after(() => rmSync(root, { recursive: true }));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  return checkLinks(root);
}

test("accepts links that work", (t) => {
  const { links, problems } = check(t, {
    "index.html": `
      <meta property="og:image" content="https://dustshop.dev/share.png">
      <link rel="stylesheet" href="/styles.css">
      <a href="#apps">Apps</a> <a href="/about">About</a> <a href="/about#work">Work</a>
      <a href="/blog/">Blog</a> <div id="apps"></div>`,
    "about.html": `<a href="/">Home</a> <a href="/#apps">Apps</a> <h2 id="work">Work</h2>`,
    "blog/index.html": `<img src="../share.png" alt="">`,
    "styles.css": `@font-face { src: url("/fonts/a.woff2"); }`,
    "fonts/a.woff2": "",
    "share.png": "",
  });
  assert.deepEqual(problems, []);
  assert.equal(links, 10);
});

test("reports missing pages, images, anchors and fonts", (t) => {
  const { problems } = check(t, {
    "index.html": `<a href="/gone">1</a> <img src="/gone.png" alt=""> <a href="#gone">2</a> <a href="/other#gone">3</a>`,
    "other.html": `<p id="here"></p>`,
    "styles.css": `@font-face { src: url("/gone.woff2"); }`,
  });
  assert.equal(problems.length, 5);
});

test("reports a missing share image given as a full address", (t) => {
  const { problems } = check(t, {
    "index.html": `<meta property="og:image" content="https://dustshop.dev/gone.png">`,
  });
  assert.equal(problems.length, 1);
});

test("reads the whole tag when an attribute contains >", (t) => {
  const { problems } = check(t, { "index.html": `<a title="a > b" href="/gone">1</a>` });
  assert.equal(problems.length, 1);
});

test("treats http addresses of the site as internal", (t) => {
  const { problems } = check(t, {
    "index.html": `<a href="http://dustshop.dev/gone">1</a> <meta property="og:image" content="http://dustshop.dev/gone.png">`,
  });
  assert.equal(problems.length, 2);
});

test("reports links to Cloudflare's settings files, which are not served", (t) => {
  const { problems } = check(t, {
    "index.html": `<a href="/_headers">1</a> <a href="/_redirects">2</a>`,
    _headers: "",
    _redirects: "",
  });
  assert.equal(problems.length, 2);
});

test("leaves other sites, comments and plain text alone", (t) => {
  const { links, problems } = check(t, {
    "index.html": `
      <!-- <a href="/gone">Old</a> -->
      <meta name="description" content="No links here">
      <a href="https://example.com/gone">Elsewhere</a> <a href="mailto:a@example.com">Email</a>`,
  });
  assert.deepEqual({ links, problems }, { links: 0, problems: [] });
});

test("fails when there are no pages to check", (t) => {
  assert.equal(check(t, { "styles.css": "" }).problems.length, 1);
});
