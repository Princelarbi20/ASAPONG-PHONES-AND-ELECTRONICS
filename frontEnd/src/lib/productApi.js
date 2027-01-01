import axiosInstance from './axios';

// Keep product lists for a minute, so going back to a page shows it at once and
// sections asking for the same list share one request. Stock and price are always
// checked again by the server when a customer adds to cart or orders.
const pendingProductRequests = new Map();
const cachedProductResponses = new Map();
const PRODUCT_RESPONSE_TTL_MS = 60_000;

// Homepage sections use the same page size so that sections showing the same
// category share a single request.
export const HOME_SECTION_LIMIT = 10;

// The API matches categories case-insensitively, so "Phones" and "phones" can
// share one request.
const normalizeParams = ({ category, ...params } = {}) => Object.fromEntries(
  Object.entries({ ...params, category: category?.trim().toLowerCase() })
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .sort(([left], [right]) => left.localeCompare(right)),
);

const getCached = (url, params) => {
  for (const [entryKey, entry] of cachedProductResponses) {
    if (entry.expiresAt <= Date.now()) cachedProductResponses.delete(entryKey);
  }
  const normalizedParams = normalizeParams(params);
  const key = `${url}?${JSON.stringify(normalizedParams)}`;
  const cached = cachedProductResponses.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return Promise.resolve(cached.response);
  }
  if (cached) cachedProductResponses.delete(key);

  const pending = pendingProductRequests.get(key);
  if (pending) return pending;

  const request = axiosInstance.get(url, {
    ...(Object.keys(normalizedParams).length ? { params: normalizedParams } : {}),
  });
  request.then((response) => {
    cachedProductResponses.set(key, { response, expiresAt: Date.now() + PRODUCT_RESPONSE_TTL_MS });
    while (cachedProductResponses.size > 50) {
      cachedProductResponses.delete(cachedProductResponses.keys().next().value);
    }
  }).catch(() => {});
  pendingProductRequests.set(key, request);
  request.finally(() => {
    if (pendingProductRequests.get(key) === request) pendingProductRequests.delete(key);
  }).catch(() => {});
  return request;
};

export const getProducts = (params) => getCached('/get-All-product', params);

// One page of one category. Options: page, limit, sort, search, minPrice, maxPrice,
// discounted, showroom.
export const getCategoryProducts = (category, params) =>
  getCached(`/products/category/${encodeURIComponent(category.trim().toLowerCase())}`, params);

// Returns { product, related } for the details page.
export const getProductById = async (id) => {
  const { data } = await axiosInstance.get(`/products/${encodeURIComponent(id)}`);
  return data;
};

export const invalidateProductCache = () => {
  cachedProductResponses.clear();
};
