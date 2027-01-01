import axiosInstance from './axios';
import { isNearGhana, normalizeRegion } from '../../../shared/deliveryAddress.js';

const ERROR_MESSAGES = {
  1: 'Location access is blocked. Allow it in your browser settings, or type your address.',
  2: 'Your device could not find your location. Please type your address.',
  3: 'Finding your location took too long. Please try again, or type your address.',
};

const OUTSIDE_GHANA_MESSAGE = 'Your location is not allowed. We only deliver in Ghana. Please type a delivery address in Ghana.';

const getPosition = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) {
    reject(new Error('This browser cannot share your location. Please type your address.'));
    return;
  }
  navigator.geolocation.getCurrentPosition(
    resolve,
    (error) => reject(new Error(ERROR_MESSAGES[error.code] || ERROR_MESSAGES[2])),
    { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
  );
});

// Asks the browser for permission, then fills as much of the address as possible.
// The coordinates always go in the GPS code field, so the rider can find the place
// even when no street name is known.
export const getCurrentLocationAddress = async () => {
  const { coords } = await getPosition();
  // Works without the map lookup; the lookup's country code below is more exact.
  if (!isNearGhana(coords.latitude, coords.longitude)) throw new Error(OUTSIDE_GHANA_MESSAGE);

  let found = null;
  try {
    const { data } = await axiosInstance.post('/reverse-geocode', {
      latitude: coords.latitude,
      longitude: coords.longitude,
    });
    found = data?.address || null;
  } catch {
    // The coordinates are still useful without a street name.
  }
  if (found?.countryCode && found.countryCode !== 'GH') {
    throw new Error(OUTSIDE_GHANA_MESSAGE);
  }
  return {
    address: {
      address: found?.address || '',
      city: found?.city || '',
      state: normalizeRegion(found?.state),
      country: 'Ghana',
      postalCode: `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`,
    },
    accuracy: Math.round(coords.accuracy),
    fromMap: Boolean(found),
  };
};
