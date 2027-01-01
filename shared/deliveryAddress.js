// Delivery address rules, used by both the checkout page and the API.
export const GHANA_REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern', 'Greater Accra', 'North East',
  'Northern', 'Oti', 'Savannah', 'Upper East', 'Upper West', 'Volta', 'Western', 'Western North',
];

// Only cities whose region is certain, matched by their exact name.
const CITY_REGIONS = {
  accra: 'Greater Accra', tema: 'Greater Accra', kumasi: 'Ashanti', takoradi: 'Western', sekondi: 'Western',
  'cape coast': 'Central', koforidua: 'Eastern', tamale: 'Northern', ho: 'Volta', sunyani: 'Bono',
  techiman: 'Bono East', goaso: 'Ahafo', bolgatanga: 'Upper East', wa: 'Upper West', damongo: 'Savannah',
  nalerigu: 'North East', dambai: 'Oti', 'sefwi wiawso': 'Western North',
};

const MAX_LENGTHS = { address: 200, city: 100, state: 100, country: 100, postalCode: 30 };
const PLACEHOLDERS = new Set(['test', 'testing', 'none', 'null', 'unknown', 'address', 'street', 'city', 'home', 'house', 'asdf', 'qwerty', 'abc', 'abcd', 'xyz']);

const clean = (value) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '');
const letterCount = (value) => (value.match(/\p{L}/gu) || []).length;
const looksFake = (value) =>
  PLACEHOLDERS.has(value.toLowerCase()) || /(\p{L})\1{3,}/iu.test(value) || !/[aeiouyɛɔ]/iu.test(value.normalize('NFD'));
const hasSymbols = (value) => /[<>{}[\]\\|^~`*=$%@_!?]/.test(value);

// The furthest points of Ghana; places just across the border can still be inside.
export const isNearGhana = (latitude, longitude) =>
  latitude >= 4.7 && latitude <= 11.2 && longitude >= -3.3 && longitude <= 1.21;

// "Greater Accra Region" and "greater accra" both become "Greater Accra".
export const normalizeRegion = (value) => {
  const name = clean(value).toLowerCase().replace(/ region$/, '');
  return GHANA_REGIONS.find((region) => region.toLowerCase() === name) || '';
};

// Returns the tidy form of a GPS code, or '' when it is not one we can use.
export const normalizeGpsCode = (value) => {
  const code = clean(value).toUpperCase();
  if (code === '00233') return code;
  const digital = code.match(/^([A-Z][A-Z0-9])[- ]?(\d{3,4})[- ]?(\d{4})$/);
  if (digital) return digital.slice(1).join('-');
  const point = code.match(/^(-?\d{1,2}\.\d{3,8})\s*,\s*(-?\d{1,2}\.\d{3,8})$/);
  return point && isNearGhana(Number(point[1]), Number(point[2])) ? `${point[1]}, ${point[2]}` : '';
};

const checkStreet = (value, city) => {
  if (!value) return 'Enter your street address.';
  if (hasSymbols(value)) return 'Remove symbols such as @, $ or * from the address.';
  if (value.length < 5 || letterCount(value) < 3 || looksFake(value)) {
    return 'Enter a real address: house number, street name or nearest landmark.';
  }
  const lower = value.toLowerCase();
  if (lower === city.toLowerCase() || normalizeRegion(value) || CITY_REGIONS[lower]) {
    return 'Add the street, house number or nearest landmark, not only the city.';
  }
  return '';
};

const checkCity = (value) => {
  if (!value) return 'Enter your city or town.';
  if (hasSymbols(value) || !/^\p{L}/u.test(value) || letterCount(value) < 2 || looksFake(value)) {
    return 'Enter a real city or town, for example Accra.';
  }
  return '';
};

// errors holds only the fields that need fixing. address is the tidied version to save.
export const validateDeliveryAddress = (input) => {
  const address = Object.fromEntries(Object.keys(MAX_LENGTHS).map((field) => [field, clean(input?.[field])]));
  const region = normalizeRegion(address.state);
  const gpsCode = normalizeGpsCode(address.postalCode);
  const cityRegion = Object.hasOwn(CITY_REGIONS, address.city.toLowerCase()) ? CITY_REGIONS[address.city.toLowerCase()] : '';

  const found = {
    address: checkStreet(address.address, address.city),
    city: checkCity(address.city),
    state: !region ? 'Choose your region.' : cityRegion && cityRegion !== region ? `${address.city} is in the ${cityRegion} region.` : '',
    country: address.country.toLowerCase() === 'ghana' ? '' : 'We only deliver in Ghana.',
    postalCode: !address.postalCode
      ? 'Enter your digital address, or 00233 if you do not know it.'
      : gpsCode ? '' : 'Use a digital address like GA-184-9063, or 00233 if you do not know it.',
  };
  for (const [field, max] of Object.entries(MAX_LENGTHS)) {
    if (address[field].length > max) found[field] = `Use ${max} characters or fewer.`;
  }
  return {
    errors: Object.fromEntries(Object.entries(found).filter(([, message]) => message)),
    address: { ...address, state: region || address.state, country: 'Ghana', postalCode: gpsCode || address.postalCode },
  };
};
