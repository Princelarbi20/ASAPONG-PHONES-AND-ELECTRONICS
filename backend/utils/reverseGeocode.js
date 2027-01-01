// Turns GPS coordinates into a street address using a Nominatim server.
// Off until REVERSE_GEOCODE_URL is set, so it can be stopped without a code change.
// Public server rules (https://operations.osmfoundation.org/policies/nominatim/):
// at most one request per second, cached results, and a named client.
const MIN_GAP_MS = 1000;
const MAX_WAIT_MS = 4000;
const MAX_CACHE_ENTRIES = 500;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const cache = new Map();
let nextRequestAt = 0;

const firstOf = (...values) => values.find((value) => typeof value === 'string' && value.trim())?.trim() || '';

const toAddress = (place = {}) => ({
  address: [
    [place.house_number, place.road].filter(Boolean).join(' '),
    firstOf(place.neighbourhood, place.suburb, place.quarter),
  ].filter(Boolean).join(', ').slice(0, 200),
  city: firstOf(place.city, place.town, place.village, place.municipality, place.county).slice(0, 100),
  state: firstOf(place.state, place.region).slice(0, 100),
  countryCode: firstOf(place.country_code).toUpperCase(),
});

// Returns null when the lookup is off, busy, or fails: customers can always type the address.
export const reverseGeocode = async (latitude, longitude) => {
  const baseUrl = process.env.REVERSE_GEOCODE_URL?.trim();
  if (!baseUrl) return null;

  // About 11 metres: enough to find the street, and lets nearby lookups share a result.
  const lat = Number(latitude).toFixed(4);
  const lon = Number(longitude).toFixed(4);
  const key = `${lat},${lon}`;
  const saved = cache.get(key);
  if (saved && saved.expiresAt > Date.now()) return saved.address;

  const startAt = Math.max(Date.now(), nextRequestAt);
  const waitMs = startAt - Date.now();
  if (waitMs > MAX_WAIT_MS) return null;
  nextRequestAt = startAt + MIN_GAP_MS;
  if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));

  try {
    const url = new URL(baseUrl);
    url.search = new URLSearchParams({ format: 'jsonv2', lat, lon, zoom: '18', addressdetails: '1', 'accept-language': 'en' });
    const response = await fetch(url, {
      headers: { 'User-Agent': process.env.REVERSE_GEOCODE_USER_AGENT?.trim() || 'online-shop-checkout/1.0' },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!data?.address) return null;
    const address = toAddress(data.address);
    if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
    cache.set(key, { address, expiresAt: Date.now() + CACHE_TTL_MS });
    return address;
  } catch (error) {
    // The customer's coordinates are deliberately left out of the log.
    console.error('[reverse-geocode] lookup_failed', error.message);
    return null;
  }
};
