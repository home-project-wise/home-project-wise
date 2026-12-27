"use strict";
// Validates the sitemap that deployment generates, not the committed copy.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..");
const BASE = "https://home-project-wise.github.io/home-project-wise/";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sitemap-"));

try {
  // Build in a throwaway copy so the checkout is never modified.
  fs.cpSync(ROOT, tmp, { recursive: true, filter: (src) => path.basename(src) !== ".git" });
  execFileSync("python3", ["scripts/rebuild_site_indexes.py"], { cwd: tmp, stdio: "pipe" });

  const read = (p) => fs.readFileSync(path.join(tmp, p), "utf8");
  const fileFor = (p) => "website/" + (p === "" ? "index.html" : p);
  const isRedirect = (html) => /http-equiv=["']refresh["']/i.test(html);
  const map = JSON.parse(read("data/ARTICLE_TOOL_MAP.json"));
  const registry = JSON.parse(read("website/tools-registry.json"));

  const locs = [...read("website/sitemap.xml").matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(locs).size, locs.length, "sitemap URLs must be unique");

  const expected = new Set([
    "", "guides.html", "about.html", "editorial-policy.html", "privacy.html", "terms.html", "contact.html",
    "tools.html", "storage.html", "home-design.html", "weekend-projects.html", "smart-home.html",
    ...map.articles.map((a) => a.path.replace(/^website\//, "")).filter((p) => !isRedirect(read("website/" + p))),
    ...registry.tools.map((t) => t.url.split("#")[0]),
  ]);
  locs.forEach((url) => {
    assert.ok(url.startsWith(BASE), "URL must use the canonical origin: " + url);
    assert.ok(!url.includes("#"), "sitemap URLs must not contain fragments: " + url);
  });
  const actual = locs.map((url) => decodeURIComponent(url.slice(BASE.length)));
  assert.deepEqual([...actual].sort(), [...expected].sort(), "generated sitemap must exactly cover public pages");

  actual.forEach((p) => {
    const html = read(fileFor(p));
    assert.ok(!isRedirect(html), "redirect stub listed in sitemap: " + p);
    const tag = (html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i) || [""])[0];
    assert.equal((tag.match(/href=["']([^"']+)["']/i) || [])[1], BASE + p, "canonical mismatch: " + p);
  });

  assert.match(read("website/robots.txt"), /^Sitemap:\s*https:\/\/home-project-wise\.github\.io\/home-project-wise\/sitemap\.xml\s*$/mi,
    "robots.txt must point to the canonical sitemap URL");
  console.log("PASS generated sitemap: " + locs.length + " public URLs");
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
