import React, { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CreditCard, History, LocateFixed, MapPin, PencilLine, Loader2, ShoppingBag, CheckCircle2 } from 'lucide-react';
import axiosInstance, { optimizeProductImageUrl, resolveApiAssetUrl } from '../../lib/axios';
import { toast } from 'react-hot-toast';
import { formatPrice } from '@/lib/utils';
import { authAction } from '../../redux/store';
import { getCurrentLocationAddress } from '@/lib/currentLocation';
import { GHANA_REGIONS, validateDeliveryAddress } from '../../../../shared/deliveryAddress.js';
import { getShippingFee } from '../../../../shared/shippingFee.js';

const EMPTY_ADDRESS = { address: '', city: '', state: '', country: 'Ghana', postalCode: '' };

// 'previous' is only offered once the customer has ordered before.
const ADDRESS_CHOICES = [
  { value: 'previous', label: 'Previous address', hint: 'Deliver to the same place as last time', icon: History },
  { value: 'location', label: 'My current location', hint: 'Find where I am now', icon: LocateFixed },
  { value: 'new', label: 'Different address', hint: 'Type another address', icon: PencilLine },
];

export const Checkout = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Read login state and user details from Redux
  const isAuthenticated = useSelector((state) => state.auth.isLogin);

  // Core component states
  const [cartItems, setCartItems] = useState([]);
  const [loadingCart, setLoadingCart] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Payment Selection State: 'COD' or 'ONLINE'
  const [paymentMethod, setPaymentMethod] = useState('COD');

  // Shipping Address Form State
  const [addressMode, setAddressMode] = useState('new'); // 'previous' | 'location' | 'new'
  const [previousAddress, setPreviousAddress] = useState(null);
  const [savedNeedsFixing, setSavedNeedsFixing] = useState(false);
  const [loadingPrevious, setLoadingPrevious] = useState(true);
  // Typed and located addresses are kept apart, so switching choices loses nothing.
  const [drafts, setDrafts] = useState({ location: EMPTY_ADDRESS, new: EMPTY_ADDRESS });
  const [locating, setLocating] = useState(false);
  const [locationResult, setLocationResult] = useState(null);
  const [locationError, setLocationError] = useState('');
  const addressData = addressMode === 'previous' ? previousAddress : drafts[addressMode];
  const [addressErrors, setAddressErrors] = useState({});

  // URL parsing helper
  const getSingleImageUrl = (imgStr) => {
    if (!imgStr) return 'https://placehold.co/150?text=No+Image';
    return optimizeProductImageUrl(resolveApiAssetUrl(imgStr.replace(/\\/g, '/')), 240);
  };

  // FETCH ACTIVE USER CART SNAPSHOT
  const fetchCartSnapshot = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoadingCart(true);
      const response = await axiosInstance.get('/cart');

      if (response.data && Array.isArray(response.data.cart)) {
        setCartItems(response.data.cart);
      } else if (response.data && Array.isArray(response.data.items)) {
        setCartItems(response.data.items);
      } else if (Array.isArray(response.data)) {
        setCartItems(response.data);
      } else {
        setCartItems([]);
      }
    } catch (err) {
      console.error("Failed to compile user checkout items summary snapshot:", err);
      toast.error("Could not verify your checkout basket items.");
    } finally {
      setLoadingCart(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCartSnapshot();
  }, [fetchCartSnapshot]);

  // A returning customer starts with the address from their latest order.
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const controller = new AbortController();
    const loadPreviousAddress = async () => {
      try {
        const { data } = await axiosInstance.get('/my-orders', {
          params: { page: 1, limit: 1 }, signal: controller.signal, timeout: 8_000,
        });
        const saved = data?.orders?.[0]?.shippingAddress;
        if (!saved) return;
        const { errors, address } = validateDeliveryAddress(saved);
        if (Object.keys(errors).length === 0) {
          setPreviousAddress(address);
          setAddressMode('previous');
        } else {
          // An older order with an incomplete address: let the customer correct it.
          setDrafts((prev) => ({ ...prev, new: { ...address, state: errors.state === 'Choose your region.' ? '' : address.state } }));
          setAddressErrors(errors);
          setSavedNeedsFixing(true);
        }
      } catch (err) {
        // Checkout still works: the customer types the address.
        if (!controller.signal.aborted) console.error('Could not load the previous address:', err);
      } finally {
        if (!controller.signal.aborted) setLoadingPrevious(false);
      }
    };
    loadPreviousAddress();
    return () => controller.abort();
  }, [isAuthenticated]);

  const findLocation = async () => {
    if (locating) return;
    setLocating(true);
    setLocationError('');
    try {
      const result = await getCurrentLocationAddress();
      setDrafts((prev) => ({ ...prev, location: result.address }));
      setLocationResult(result);
      setAddressErrors({});
    } catch (err) {
      setLocationError(err.message);
    } finally {
      setLocating(false);
    }
  };

  const chooseAddressMode = (mode) => {
    setAddressMode(mode);
    setAddressErrors({});
    if (mode === 'location' && !locationResult) findLocation();
  };

  // Pricing Engine Calculations
  const subtotal = cartItems.reduce((acc, item) => {
    const price = Math.round(Number(item.productId?.price) || 0);
    return acc + price * (item.quantity || 1);
  }, 0);

  const shipping = getShippingFee(subtotal);
  const total = subtotal + shipping;

  // Form Input Change Handler
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setDrafts((prev) => ({ ...prev, [addressMode]: { ...prev[addressMode], [name]: value } }));
    setAddressErrors((prev) => ({ ...prev, [name]: '' }));
  };

  // Check a field once the customer leaves it, without complaining about untouched ones.
  const handleAddressBlur = ({ target: { name, value } }) => {
    if (!value.trim()) return;
    const { errors } = validateDeliveryAddress(addressData);
    setAddressErrors((prev) => ({ ...prev, [name]: errors[name] || '', ...(name === 'city' && addressData.state ? { state: errors.state || '' } : {}) }));
  };

  const showAddressErrors = (errors) => {
    setAddressErrors(errors);
    const firstField = Object.keys(EMPTY_ADDRESS).find((field) => errors[field]);
    window.setTimeout(() => document.getElementById(firstField)?.focus(), 0);
  };

  // HANDLER: PLACE THE FINAL ORDER OR INITIALIZE PAYMENT
  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    const { errors: nextErrors, address: shippingAddress } = validateDeliveryAddress(addressData);
    if (Object.keys(nextErrors).length > 0) {
      showAddressErrors(nextErrors);
      return;
    }

    if (cartItems.length === 0) {
      toast.error("Your shopping cart is empty!");
      return;
    }

    const orderToastId = toast.loading("Processing order...");
    try {
      setSubmittingOrder(true);

      // 1. Create the pending order first in backend
      const orderResponse = await axiosInstance.post(
        '/create-order',
        { 
          shippingAddress,
          paymentMethod 
        },
        { withCredentials: true }
      );

      if (!orderResponse.data.success) {
        throw new Error(orderResponse.data.message || "Failed to create order");
      }

      const createdOrder = orderResponse.data.order || orderResponse.data.data;
      const orderId = createdOrder?._id;

      // 2. Handle Payment logic based on selected method
      if (paymentMethod === 'ONLINE') {
        toast.loading("Redirecting to payment gateway...", { id: orderToastId });

        // Initialize Paystack Payment
        const paymentResponse = await axiosInstance.post(
          '/payment/initialize',
          {
            orderId: orderId
          },
          { withCredentials: true }
        );

        if (paymentResponse.data.success && paymentResponse.data.data?.authorization_url) {
          // Clear cart state before redirecting
          dispatch(authAction.setCart([]));
          setCartItems([]);
          
          // Redirect user to Paystack checkout page
          window.location.href = paymentResponse.data.data.authorization_url;
        } else {
          toast.error("Failed to initialize payment gateway.", { id: orderToastId });
        }

      } else {
        // COD Route
        dispatch(authAction.setCart([]));
        setCartItems([]);
        toast.success("Order placed successfully!", { id: orderToastId });
        navigate('/');
      }

    } catch (err) {
      console.error("Checkout submission failed:", err);
      // The server checks the address too; show its answer beside the right box.
      const serverErrors = Object.fromEntries((err.response?.data?.errors || [])
        .filter(({ field }) => field?.startsWith('shippingAddress.'))
        .map(({ field, message }) => [field.replace('shippingAddress.', ''), message]));
      if (Object.keys(serverErrors).length > 0) {
        if (addressMode === 'previous') {
          setDrafts((prev) => ({ ...prev, new: shippingAddress }));
          setAddressMode('new');
        }
        showAddressErrors(serverErrors);
      }
      toast.error(err.response?.data?.message || "Could not complete your purchase transaction.", { id: orderToastId });
    } finally {
      setSubmittingOrder(false);
    }
  };

  // Guard Clause: User is not logged in
  if (!isAuthenticated) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Please sign in</h2>
        <p className="text-gray-500 mt-2 max-w-sm mx-auto">
          You need to be logged in to your account to process order parameters checking out workflow sheets.
        </p>
        <Link to="/auth/login" className="inline-block mt-6 bg-green-600 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-green-700 transition shadow-sm">
          Sign In Now
        </Link>
      </div>
    );
  }

  // Loading indicator for basic data verification checks
  if (loadingCart || loadingPrevious) {
    return (
      <div className="flex flex-col justify-center items-center py-24 gap-3">
        <Loader2 className="w-9 h-9 text-green-600 animate-spin" />
        <p className="text-xs text-gray-400 font-medium tracking-wide">Syncing checkout matrix validation configurations...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <Link to="/cart" className="inline-flex items-center gap-2 font-bold text-black text-[10px] hover:bg-green-100 uppercase tracking-wider transition-colors border p-2 bg-green-50">
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Cart
        </Link>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mt-3">Shipping Address</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* SHIPPING FORM FIELDS LAYOUT */}
        <form noValidate onSubmit={handlePlaceOrder} className="lg:col-span-7 bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <MapPin className="w-5 h-5 text-green-600" />
            <h2 className="text-lg font-bold text-gray-950">Shipping Details</h2>
          </div>

          {previousAddress && (
            <fieldset>
              <legend className="mb-3 text-sm font-semibold text-gray-700">Where should we deliver this order?</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {ADDRESS_CHOICES.map(({ value, label, hint, icon: Icon }) => (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition focus-within:ring-2 focus-within:ring-green-500 ${
                      addressMode === value ? 'border-green-600 bg-green-50/30 ring-1 ring-green-600' : 'border-slate-200 bg-slate-50 hover:bg-gray-100'
                    }`}
                  >
                    <input
                      type="radio"
                      name="addressMode"
                      value={value}
                      checked={addressMode === value}
                      onChange={() => chooseAddressMode(value)}
                      className="sr-only"
                    />
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-bold text-gray-900">{label}</span>
                      <span className="block text-xs text-gray-500">{hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {savedNeedsFixing && Object.values(addressErrors).some(Boolean) && (
            <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              We filled in the address from your last order. Please correct the details marked in red.
            </p>
          )}

          {addressMode === 'location' && (
            <div className="space-y-2 text-sm" aria-live="polite">
              {locating ? (
                <p className="flex items-center gap-2 text-gray-600"><Loader2 className="h-4 w-4 animate-spin text-green-600" /> Finding your location…</p>
              ) : (
                <>
                  {locationError && <p role="alert" className="text-red-600">{locationError}</p>}
                  {!locationError && locationResult && (
                    <p className="text-gray-600">
                      Location found, accurate to about {locationResult.accuracy.toLocaleString('en-US')} metres. Check the details and fill in anything missing.
                    </p>
                  )}
                  {!locationError && locationResult?.accuracy > 200 && (
                    <p className="text-amber-700">This is only a rough location. Please correct the address before ordering.</p>
                  )}
                  <button type="button" onClick={findLocation} className="cursor-pointer font-semibold text-green-700 underline">
                    Find my location again
                  </button>
                  {locationResult?.fromMap && (
                    <p className="text-xs text-gray-500">
                      Address data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">OpenStreetMap contributors</a>
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {addressMode === 'previous' ? (
            <address className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm not-italic leading-relaxed text-gray-700">
              <span className="block font-semibold text-gray-900">{addressData.address}</span>
              <span className="block">{addressData.city}, {addressData.state}</span>
              <span className="block">{addressData.country}</span>
              <span className="block">Digital address / GPS: {addressData.postalCode}</span>
            </address>
          ) : (
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5" htmlFor="address">Street Address</label>
              <input
                type="text"
                name="address"
                required
                maxLength={200}
                id="address"
                aria-invalid={Boolean(addressErrors.address)}
                aria-describedby={addressErrors.address ? 'address-error' : undefined}
                onBlur={handleAddressBlur}
                value={addressData.address}
                onChange={handleInputChange}
                placeholder="House number, street or nearest landmark"
                className="w-full px-4 py-2.5 text-sm rounded-lg border border-gray-300 focus:ring-2 focus:outline-none focus:ring-green-300 bg-gray-50/30 text-gray-800 font-medium"
              />
              {addressErrors.address && <p id="address-error" className="mt-1 text-xs text-red-600">{addressErrors.address}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5" htmlFor="city">City</label>
                <input
                  type="text"
                  name="city"
                  required
                  maxLength={100}
                  id="city"
                  aria-invalid={Boolean(addressErrors.city)}
                  aria-describedby={addressErrors.city ? 'city-error' : undefined}
                  onBlur={handleAddressBlur}
                  value={addressData.city}
                  onChange={handleInputChange}
                  placeholder="Accra, Kumasi, etc."
                  className="w-full px-4 py-2.5 text-sm rounded-lg border border-gray-300 focus:ring-2 focus:outline-none focus:ring-green-300 bg-gray-50/30 text-gray-800 font-medium"
                />
                {addressErrors.city && <p id="city-error" className="mt-1 text-xs text-red-600">{addressErrors.city}</p>}
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5" htmlFor="state">Region</label>
                <select
                  name="state"
                  required
                  id="state"
                  aria-invalid={Boolean(addressErrors.state)}
                  aria-describedby={addressErrors.state ? 'state-error' : undefined}
                  onBlur={handleAddressBlur}
                  value={addressData.state}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 text-sm rounded-lg border border-gray-300 focus:ring-2 focus:outline-none focus:ring-green-300 bg-gray-50/30 text-gray-800 font-medium"
                >
                  <option value="">Choose your region</option>
                  {GHANA_REGIONS.map((region) => <option key={region} value={region}>{region}</option>)}
                </select>
                {addressErrors.state && <p id="state-error" className="mt-1 text-xs text-red-600">{addressErrors.state}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Country</label>
                <input
                  type="text"
                  name="country"
                  required
                  maxLength={100}
                  value={addressData.country}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 text-sm rounded-lg border border-gray-300 bg-gray-200 text-gray-500 font-bold cursor-not-allowed"
                  disabled
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5" htmlFor="postalCode">Digital Address / GPS Code</label>
                <input
                  type="text"
                  name="postalCode"
                  required
                  maxLength={30}
                  id="postalCode"
                  aria-invalid={Boolean(addressErrors.postalCode)}
                  aria-describedby={addressErrors.postalCode ? 'postalCode-error' : undefined}
                  onBlur={handleAddressBlur}
                  value={addressData.postalCode}
                  onChange={handleInputChange}
                  placeholder="GA-184-9063"
                  className="w-full px-4 py-2.5 text-sm rounded-lg border border-gray-300 focus:ring-2 focus:outline-none focus:ring-green-300 bg-gray-50/30 text-gray-800 font-medium"
                />
                {addressErrors.postalCode
                  ? <p id="postalCode-error" className="mt-1 text-xs text-red-600">{addressErrors.postalCode}</p>
                  : <p className="mt-1 text-xs text-gray-500">Find it in the GhanaPostGPS app. Enter 00233 if you do not know it.</p>}
              </div>
            </div>
          </div>
          )}

          {/* PAYMENT OPTIONS */}
          <div className="flex items-center gap-2 border-t border-gray-100 pt-6 pb-2">
            <CreditCard className="w-5 h-5 text-green-600" />
            <h2 className="text-lg font-bold text-gray-950">Payment Method</h2>
          </div>

          <div className="space-y-3">
            {/* CASH ON DELIVERY OPTION */}
            <label 
              onClick={() => setPaymentMethod('COD')}
              className={`p-4 border rounded-lg flex items-center justify-between cursor-pointer transition ${
                paymentMethod === 'COD' 
                  ? 'border-green-600 bg-green-50/30 ring-1 ring-green-600' 
                  : 'border-slate-200 bg-slate-50 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center gap-3">
                <input 
                  type="radio" 
                  name="paymentMethod" 
                  checked={paymentMethod === 'COD'} 
                  onChange={() => setPaymentMethod('COD')}
                  className="w-4 h-4 text-green-600 focus:ring-green-500"
                />
                <div>
                  <span className="text-sm text-gray-900 font-bold block">Cash On Delivery (COD)</span>
                  <span className="text-xs text-gray-500">Pay cash upon receiving your order</span>
                </div>
              </div>
              {paymentMethod === 'COD' && <CheckCircle2 className="w-5 h-5 text-green-600" />}
            </label>

            {/* PAY BEFORE DELIVERY OPTION */}
            <label 
              onClick={() => setPaymentMethod('ONLINE')}
              className={`p-4 border rounded-lg flex items-center justify-between cursor-pointer transition ${
                paymentMethod === 'ONLINE' 
                  ? 'border-green-600 bg-green-50/30 ring-1 ring-green-600' 
                  : 'border-slate-200 bg-slate-50 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center gap-3">
                <input 
                  type="radio" 
                  name="paymentMethod" 
                  checked={paymentMethod === 'ONLINE'} 
                  onChange={() => setPaymentMethod('ONLINE')}
                  className="w-4 h-4 text-green-600 focus:ring-green-500"
                />
                <div>
                  <span className="text-sm text-gray-900 font-bold block">Pay Before Delivery</span>
                  <span className="text-xs text-gray-500">Instant & secure card / Mobile Money payment</span>
                </div>
              </div>
              {paymentMethod === 'ONLINE' && <CheckCircle2 className="w-5 h-5 text-green-600" />}
            </label>
          </div>

          <button
            type="submit"
            disabled={submittingOrder || cartItems.length === 0 || (addressMode === 'location' && locating)}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3.5 rounded-lg shadow-md transition disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer text-sm tracking-wide"
          >
            {submittingOrder ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Processing order...
              </>
            ) : paymentMethod === 'ONLINE' ? (
              "Pay Now"
            ) : (
              "Confirm & Authorize Order"
            )}
          </button>
        </form>

        {/* ORDER SUMMARY */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-950 border-b border-gray-100 pb-3">Purchase Invoice Summary</h2>

            <div className="max-h-[220px] overflow-y-auto divide-y divide-gray-100 pr-1 select-none">
              {cartItems.map((item) => {
                const product = item.productId || {};
                return (
                  <div key={product._id || item._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="w-12 h-12 bg-white rounded-md border border-gray-100 flex items-center justify-center overflow-hidden p-1 shrink-0">
                      <img
                        src={getSingleImageUrl(product.images?.[0] || product.image)}
                        alt={product.name || "Snapshot preview"}
                        className="object-contain w-full h-full"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-gray-900 truncate">{product.name || "Catalog Asset"}</h4>
                      <p className="text-[11px] text-gray-400 font-semibold mt-0.5">Qty: {item.quantity || 1}</p>
                    </div>
                    <span className="text-xs font-bold text-gray-800 shrink-0">
                      {formatPrice(Math.round(Number(product.price) || 0) * (item.quantity || 1))}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-gray-100 pt-4 space-y-2 text-sm text-gray-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-gray-900">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="font-semibold text-gray-900">
                  {shipping === 0 ? <span className="text-green-600 font-bold">FREE</span> : formatPrice(shipping)}
                </span>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 flex justify-between items-baseline">
              <span className="text-base font-bold text-gray-950">Total Billing amount</span>
              <span className="text-2xl font-black text-green-600">{formatPrice(total)}</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Checkout;
