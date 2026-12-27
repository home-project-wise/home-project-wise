"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const BASE = "https://home-project-wise.github.io/home-project-wise/";
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const map = JSON.parse(read("data/ARTICLE_TOOL_MAP.json"));
const registry = JSON.parse(read("website/tools-registry.json"));
const xml = read("website/sitemap.xml");
const robots = read("website/robots.txt");

const locs = [...xml.matchAll(/<loc>\\s*([^<]+)\\s*<\\/loc>/g)].map((m) => m[1].trim());
assert.ok(locs.length > 0, "sitemap must contain URLs");
assert.equal(new Set(locs).size, locs.length, "sitemap URLs must be unique");
locs.forEach((url) => {
  assert.ok(url.startsWith(BASE), "URL must use the canonical GitHub Pages origin: " + url);
  assert.ok(!url.includes("#"), "sitemap URLs must not contain fragments: " + url);
});

const expectedPaths = new Set([
  "",
  "guides.html",
  "about.html",
  "editorial-policy.html",
  "privacy.html",
  "terms.html",
  "contact.html",
  ...map.articles.map((a) => a.path.replace(/^website\\//, "")),
  ...registry.tools.map((t) => t.url.split("#")[0]),
]);
const actualPaths = locs.map((url) => decodeURIComponent(url.slice(BASE.length)));
assert.deepEqual([...actualPaths].sort(), [...expectedPaths].sort(),
  "sitemap must exactly cover the article map, registered public tool pages and core static pages");

expectedPaths.forEach((p) => {
  const file = p === "" ? "website/index.html" : "website/" + p;
  assert.ok(fs.existsSync(path.join(ROOT, file)), "sitemap target is missing: " + file);
});
assert.match(robots, /^Sitemap:\\s*https:\\/\\/home-project-wise\\.github\\.io\\/home-project-wise\\/sitemap\\.xml\\s*$/mi,
  "robots.txt must point to the canonical sitemap URL");

console.log("PASS sitemap URLs are unique, canonical, fragment-free and match all current article/tool/core-page sources");
