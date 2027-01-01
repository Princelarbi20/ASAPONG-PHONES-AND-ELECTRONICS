import { reverseGeocode } from '../../utils/reverseGeocode.js';

// address is null when no street could be found; checkout then asks the customer to type it.
export const reverseGeocodeController = async (req, res, next) => {
  try {
    const address = await reverseGeocode(req.body.latitude, req.body.longitude);
    return res.status(200).json({ success: true, address });
  } catch (error) {
    return next(error);
  }
};
