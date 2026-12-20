import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSitemap, createSitemapCandidateSearch } from '../src/providers/sitemap.js';

test('sitemap parser accepts only HTTPS URLs on the exact merchant host', () => {
  const xml = `<urlset>
    <url><loc>https://shop.test/products/cement-80lb</loc></url>
    <url><loc>https://shop.test/p/sku-123</loc></url>
    <url><loc>http://shop.test/products/insecure</loc></url>
    <url><loc>https://evil.test/products/poison</loc></url>
    <url><loc>https://shop.test/category/cement</loc></url>
    <url><loc>https://shop.test/sitemap-products.xml</loc></url>
  </urlset>`;
  const r = parseSitemap(xml, { host: 'shop.test' });
  assert.deepEqual(r.productUrls, ['https://shop.test/products/cement-80lb', 'https://shop.test/p/sku-123']);
  assert.deepEqual(r.sitemaps, ['https://shop.test/sitemap-products.xml']);
});

test('sitemap discovery is disabled unless merchant terms are explicitly reviewed', async () => {
  let requests = 0;
  const search = createSitemapCandidateSearch({
    fetcher: { async fetchPage() { requests++; return '<urlset></urlset>'; } },
    merchants: [{ host: 'shop.test', enabled: true, termsReviewed: false }],
  });
  assert.deepEqual(await search(), []);
  assert.equal(requests, 0);
});

test('sitemap discovery filters product URLs to the requested material', async () => {
  const fetcher = { async fetchPage(url) {
    if (url.endsWith('/sitemap.xml')) return '<sitemapindex><sitemap><loc>https://shop.test/products.xml</loc></sitemap></sitemapindex>';
    return '<urlset><url><loc>https://shop.test/products/portland-cement-94lb</loc></url><url><loc>https://shop.test/products/drywall-4x8</loc></url></urlset>';
  } };
  const search = createSitemapCandidateSearch({
    fetcher,
    merchants: [{ id: 'shop', host: 'shop.test', enabled: true, termsReviewed: true, automatedUseAllowed: true }],
    maxCandidates: 5,
  });
  assert.deepEqual(await search({ query: 'Portland cement 94 lb' }), ['https://shop.test/products/portland-cement-94lb']);
});

test('sitemap discovery follows a bounded same-host product sitemap and deduplicates URLs', async () => {
  const requests = [];
  const fetcher = { async fetchPage(url) {
    requests.push(url);
    if (url.endsWith('/sitemap.xml')) return '<sitemapindex><sitemap><loc>https://shop.test/sitemap-products.xml</loc></sitemap></sitemapindex>';
    return '<urlset><url><loc>https://shop.test/products/cement</loc></url><url><loc>https://evil.test/products/nope</loc></url><url><loc>https://shop.test/products/cement</loc></url></urlset>';
  } };
  const search = createSitemapCandidateSearch({
    fetcher,
    merchants: [{ id: 'shop', host: 'shop.test', enabled: true, termsReviewed: true, automatedUseAllowed: true }],
    maxCandidates: 5,
  });
  assert.deepEqual(await search(), ['https://shop.test/products/cement']);
  assert.deepEqual(requests, ['https://shop.test/sitemap.xml', 'https://shop.test/sitemap-products.xml']);
});
