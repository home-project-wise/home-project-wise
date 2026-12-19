// ZIP -> stores. The engine never claims local pricing without a locator that returned stores.
const R_MI = 3958.8;
const rad = (d) => (d * Math.PI) / 180;

export function distanceMi(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R_MI * Math.asin(Math.sqrt(h));
}

// zipCentroids: { '94101': {lat, lon} } (e.g. built from the public-domain US Census ZCTA gazetteer)
// stores: [{ sellerId, storeId, lat, lon }] (supplied by a partner store directory)
export function createZipStoreLocator({ zipCentroids, stores }) {
  return async function locate(zip, radiusMi) {
    const c = zipCentroids[zip];
    if (!c) return [];
    return stores
      .map((s) => ({ sellerId: s.sellerId, storeId: s.storeId, distanceMi: Math.round(distanceMi(c, s) * 10) / 10 }))
      .filter((s) => s.distanceMi <= radiusMi)
      .sort((a, b) => a.distanceMi - b.distanceMi);
  };
}
