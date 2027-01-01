import { toast } from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

// One id for every cart message: a new one replaces the last instead of stacking up.
const CART_TOAST_ID = 'cart';

const showCartToast = ({ title, detail, isError = false }) => toast.custom((t) => (
  <div
    role={isError ? 'alert' : 'status'}
    className={`flex w-[calc(100vw-2rem)] max-w-sm items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-lg transition duration-200 motion-reduce:transition-none ${
      t.visible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
    }`}
  >
    {isError
      ? <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
      : <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" aria-hidden="true" />}
    <div className="min-w-0 flex-1">
      <p className="text-sm font-semibold text-gray-900">{title}</p>
      {detail && <p className="truncate text-xs text-gray-500">{detail}</p>}
    </div>
    {!isError && (
      <Link
        to="/cart"
        onClick={() => toast.dismiss(t.id)}
        className="shrink-0 rounded-md px-2 py-1 text-sm font-semibold text-green-700 hover:bg-green-50"
      >
        View cart
      </Link>
    )}
  </div>
), { id: CART_TOAST_ID, duration: isError ? 4000 : 3000 });

export const showAddedToCart = (name, quantity = 1) => showCartToast({
  title: 'Added to cart',
  detail: quantity > 1 ? `${quantity} × ${name}` : name,
});

export const showCartError = (error) => showCartToast({
  title: error?.response?.status === 401
    ? 'Please log in to add items to your cart.'
    : error?.response?.data?.message || 'Could not add this to your cart. Please try again.',
  isError: true,
});

export const showCartLoginNeeded = () => showCartToast({
  title: 'Please log in to add items to your cart.',
  isError: true,
});
