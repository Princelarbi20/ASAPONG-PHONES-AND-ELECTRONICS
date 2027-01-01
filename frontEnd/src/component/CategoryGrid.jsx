import React, { useState, useEffect, useRef } from 'react';
import { Link, useOutletContext, useNavigate } from 'react-router-dom';
import axiosInstance, { optimizeProductImageUrl, resolveApiAssetUrl } from '@/lib/axios';
import { getCategoryProducts } from '@/lib/productApi';
import { useIsVisible, useLastSlideToLoad } from '@/lib/useIsVisible';
import PaginationControls from '@/component/PaginationControls';
import { AlertCircle, ArrowUpDown, Eye, ShoppingCart, Heart, SlidersHorizontal, Tag, X } from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { showAddedToCart, showCartError, showCartLoginNeeded } from '@/component/cartToast';
import { useSelector, useDispatch } from 'react-redux';
import { authAction } from '@/redux/store';

const PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 300;

// Showroom buttons and the name the server knows each one by.
const SHOWROOMS = {
  'Deals of the week': 'deals',
  'Speed Shopping': 'speed',
  'Explore our Products': undefined,
  'Best selling': 'best',
};

// Whole cedis, or '' for "no limit".
const toPriceLimit = (value) => {
  const amount = Math.floor(Number(value));
  return value !== '' && Number.isFinite(amount) && amount > 0 ? Math.min(amount, 100000000) : '';
};

const getDisplayProductName = (name) =>
  typeof name === 'string' ? name.replace(/^\s*the\s+/i, '').trim() : name;

// Isolated Performance Image Slider Component with rigid single viewport bounds
function ProductImageSlider({ images, isSoldOut, altText, productId }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [ref, isVisible] = useIsVisible();
  const lastToLoad = useLastSlideToLoad(currentIndex, isVisible);
  const totalImages = images ? images.length : 0;
  const hasMultipleImages = totalImages > 1;

  const getSingleImageUrl = (imgStr) => {
    if (!imgStr) return 'https://placehold.co/600x400?text=No+Image';
    if (typeof imgStr !== 'string') return 'https://placehold.co/600x400?text=No+Image';
    if (imgStr.startsWith('http') || imgStr.startsWith('data:')) return optimizeProductImageUrl(imgStr, 480);
    return optimizeProductImageUrl(resolveApiAssetUrl(imgStr.replace(/\\/g, '/')), 480);
  };

  useEffect(() => {
    if (!hasMultipleImages || isSoldOut || !isVisible) return;

    const stringHash = productId ? productId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) : 0;
    const baseInterval = 5000;
    const staggeredDelayOffset = (stringHash % 8) * 500;
    const totalCalculatedTiming = baseInterval + staggeredDelayOffset;

    const slideTimer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % totalImages);
    }, totalCalculatedTiming);

    return () => clearInterval(slideTimer);
  }, [hasMultipleImages, totalImages, isSoldOut, productId, isVisible]);

  return (
    <div ref={ref} className="w-full h-full relative overflow-hidden bg-white flex items-center justify-center">
      <div
        className="flex h-full flex-row transition-transform duration-700 ease-in-out"
        style={{
          transform: `translateX(-${currentIndex * 100}%)`,
          width: `${totalImages > 0 ? totalImages * 100 : 100}%`
        }}
      >
        {totalImages > 0 ? (
          images.map((img, idx) => (
            <div
              key={idx}
              className="h-full w-full min-w-full shrink-0 flex items-center justify-center p-2"
              style={{ width: '100%', minWidth: '100%' }}
            >
              {idx <= lastToLoad && <img
                className={`max-w-full max-h-full object-contain transition-opacity duration-300 ${isSoldOut ? 'opacity-60' : 'group-hover/image:scale-105'}`}
                src={getSingleImageUrl(img)}
                alt={`${altText} view ${idx + 1}`}
                loading="lazy"
                decoding="async"
              />}
            </div>
          ))
        ) : (
          <div className="w-full h-full min-w-full shrink-0 flex items-center justify-center p-2" style={{ width: '100%', minWidth: '100%' }}>
            <img
              className={`max-w-full max-h-full object-contain ${isSoldOut ? 'opacity-60' : ''}`}
              src={getSingleImageUrl(null)}
              alt={altText}
              loading="lazy"
              decoding="async"
            />
          </div>
        )}
      </div>
    </div>
  );
}

// Skeleton component for the product card
function ProductCardSkeleton() {
  return (
    <div className="flex flex-col group border border-gray-200/70 rounded-xl p-3.5 bg-white transition-all duration-300 relative animate-pulse">
      {/* Image Placeholder */}
      <div className="bg-gray-200 rounded-lg aspect-square w-full"></div>

      {/* Details Placeholder */}
      <div className="flex flex-col text-left mt-4 space-y-2">
        {/* Title Placeholder */}
        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>

        {/* Price Placeholder */}
        <div className="flex items-baseline gap-1.5 pt-2">
          <div className="h-5 bg-gray-300 rounded w-1/4"></div>
        </div>
      </div>
    </div>
  );
}

// Map of complete Tailwind class strings to prevent purge issues
const mobileGridMap = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  'grid-cols-1': 'grid-cols-1',
  'grid-cols-2': 'grid-cols-2',
  'grid-cols-3': 'grid-cols-3',
  'grid-cols-4': 'grid-cols-4',
};

const tabletGridMap = {
  1: 'sm:grid-cols-1 md:grid-cols-1',
  2: 'sm:grid-cols-2 md:grid-cols-2',
  3: 'sm:grid-cols-2 md:grid-cols-3',
  4: 'sm:grid-cols-2 md:grid-cols-4',
  'md:grid-cols-2': 'sm:grid-cols-2 md:grid-cols-2',
  'md:grid-cols-3': 'sm:grid-cols-2 md:grid-cols-3',
  'md:grid-cols-4': 'sm:grid-cols-2 md:grid-cols-4',
};

const desktopGridMap = {
  1: 'xl:grid-cols-1',
  2: 'xl:grid-cols-2',
  3: 'xl:grid-cols-3',
  4: 'xl:grid-cols-4',
  'xl:grid-cols-2': 'xl:grid-cols-2',
  'xl:grid-cols-3': 'xl:grid-cols-3',
  'xl:grid-cols-4': 'xl:grid-cols-4',
};

export default function CategoryGrid({
  categoryName,
  gridColsMobile = 2,  // Accepts numbers (1, 2, 3) or strings ('grid-cols-1', 'grid-cols-2')
  gridColsTablet = 3,  // Accepts numbers or full Tailwind strings
  gridColsDesktop = 3, // Accepts numbers or full Tailwind strings
}) {
  const { globalSearchQuery } = useOutletContext() || {};
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const isLogin = useSelector((state) => state.auth.isLogin);

  const galleryRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [sortOrder, setSortOrder] = useState('newest');

  // Mobile Drawer Toggle State
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Sidebar Filtering UI States
  const [minPriceInput, setMinPriceInput] = useState('0');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [activeMinPrice, setActiveMinPrice] = useState('');
  const [activeMaxPrice, setActiveMaxPrice] = useState('');
  const [isDiscountedOnly, setIsDiscountedOnly] = useState(false);
  const [activeShowroom, setActiveShowroom] = useState('Explore our Products');

  // Resolve grid class definitions safely
  const mobileClass = mobileGridMap[gridColsMobile] || 'grid-cols-2';
  const tabletClass = tabletGridMap[gridColsTablet] || 'sm:grid-cols-2 md:grid-cols-3';
  const desktopClass = desktopGridMap[gridColsDesktop] || 'xl:grid-cols-3';
  const gridLayoutClass = `grid ${mobileClass} ${tabletClass} ${desktopClass} gap-4`;

  // Wait for a pause in typing before asking the server.
  const [searchText, setSearchText] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchText((globalSearchQuery || '').trim().toLowerCase().slice(0, 100));
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [globalSearchQuery]);

  // Any new filter, sort or search starts again from page 1.
  const filterKey = JSON.stringify([categoryName, searchText, sortOrder, activeMinPrice, activeMaxPrice, isDiscountedOnly, activeShowroom]);
  const [pageState, setPageState] = useState({ filterKey, page: 1 });
  const page = pageState.filterKey === filterKey ? pageState.page : 1;
  const goToPage = (nextPage) => {
    setPageState({ filterKey, page: nextPage });
    galleryRef.current?.scrollTo({ top: 0 });
  };

  useEffect(() => {
    let active = true; // ignores a slow reply once the filters or page have changed
    const loadPage = async () => {
      setLoading(true);
      setErrorMsg('');
      try {
        const { data } = await getCategoryProducts(categoryName, {
          page,
          limit: PAGE_SIZE,
          sort: sortOrder,
          search: searchText,
          minPrice: activeMinPrice,
          maxPrice: activeMaxPrice,
          discounted: isDiscountedOnly || undefined,
          showroom: SHOWROOMS[activeShowroom],
        });
        if (!active) return;
        setProducts(data.products || []);
        setPagination(data.pagination || { total: 0, totalPages: 0 });
      } catch (err) {
        if (!active) return;
        console.error(`Error fetching catalog segment for ${categoryName}:`, err);
        setProducts([]);
        setPagination({ total: 0, totalPages: 0 });
        setErrorMsg(err.response?.data?.message || 'Unable to access catalog collections at this moment.');
      }
      setLoading(false);
    };
    loadPage();
    return () => { active = false; };
  }, [categoryName, page, sortOrder, searchText, activeMinPrice, activeMaxPrice, isDiscountedOnly, activeShowroom]);

  const handleApplyPriceFilter = () => {
    setActiveMinPrice(toPriceLimit(minPriceInput));
    setActiveMaxPrice(toPriceLimit(maxPriceInput));
    setIsMobileFilterOpen(false);
  };

  const handleAddToCart = async (e, productId, name) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isLogin) {
      showCartLoginNeeded();
      navigate('/auth/login');
      return;
    }

    try {
      const { data } = await axiosInstance.post(
        '/add-to-cart',
        { productId, quantity: 1 }
      );
      dispatch(authAction.setCart(data.cart));
      showAddedToCart(name);
    } catch (err) {
      console.error('Error adding to cart:', err);
      showCartError(err);
    }
  };

  const handleAddToWishlist = (e, productId) => {
    e.preventDefault();
    e.stopPropagation();
    console.log(`Add item ${productId} to user wishlist`);
  };

  const renderFilterContent = () => (
    <>
      <div className="flex items-center justify-between border-b border-gray-100 pb-3 shrink-0">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-rose-800" />
          <h2 className="text-base font-extrabold text-gray-900 uppercase tracking-wide">Filters</h2>
        </div>
        <button
          onClick={() => setIsMobileFilterOpen(false)}
          className="lg:hidden p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Price Range */}
      <div className="space-y-3 shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
          <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Price Range</h3>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Min</label>
            <div className="flex items-center border border-gray-200 rounded-lg px-2.5 py-1.5 bg-gray-50/50">
              <span className="text-xs text-gray-400 font-medium mr-1">₵</span>
              <input
                type="number"
                value={minPriceInput}
                onChange={(e) => setMinPriceInput(e.target.value)}
                className="w-full text-xs font-semibold bg-transparent focus:outline-none text-gray-700"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Max</label>
            <div className="flex items-center border border-gray-200 rounded-lg px-2.5 py-1.5 bg-gray-50/50">
              <span className="text-xs text-gray-400 font-medium mr-1">₵</span>
              <input
                type="number"
                placeholder="Any"
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                className="w-full text-xs font-semibold bg-transparent focus:outline-none text-gray-700"
              />
            </div>
          </div>
        </div>

        <button
          onClick={handleApplyPriceFilter}
          className="w-full py-2 bg-rose-800 hover:bg-rose-900 text-white rounded-lg text-xs font-bold uppercase tracking-wider shadow-sm transition-all duration-200"
        >
          Apply Price Filter
        </button>

        <div className="flex justify-between items-center bg-rose-50/50 border border-rose-100/70 rounded-lg p-2.5 text-[11px]">
          <span className="text-rose-800 font-medium">Active:</span>
          <span className="font-bold text-rose-900">₵{activeMinPrice || 0} – {activeMaxPrice ? `₵${activeMaxPrice}` : 'Any'}</span>
        </div>
      </div>

      {/* Toggle Discount Switch */}
      <div className="flex items-center justify-between border-t border-b border-gray-100 py-4 shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-rose-50 rounded-lg text-rose-800">
            <Tag className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold text-gray-700">Discounted Only</span>
        </div>
        <label className="relative inline-flex items-center cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isDiscountedOnly}
            onChange={(e) => {
              setIsDiscountedOnly(e.target.checked);
              if (window.innerWidth < 1024) setIsMobileFilterOpen(false);
            }}
            className="sr-only peer"
          />
          <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-800"></div>
        </label>
      </div>

      {/* Showrooms */}
      <div className="space-y-3 shrink-0 pb-6">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
          <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Showrooms</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.keys(SHOWROOMS).map((tag) => (
            <button
              key={tag}
              onClick={() => {
                setActiveShowroom(tag);
                if (window.innerWidth < 1024) setIsMobileFilterOpen(false);
              }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all duration-200 ${activeShowroom === tag
                ? 'bg-rose-800 text-white shadow-xs'
                : 'bg-gray-50 border border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-100'
                }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
    </>
  );

  return (
    <div className="max-w-[1440px] mx-auto p-4 md:p-6 font-sans antialiased text-gray-900 bg-white h-[calc(100vh-80px)] flex flex-col overflow-hidden relative">

      {/*  1. MOBILE DEVICE TOP CONTROLS STRIP */}
      <div className="lg:hidden shrink-0 sticky top-0 z-40 flex items-center gap-3 bg-white pb-4 border-b border-gray-100">
        <button
          onClick={() => setIsMobileFilterOpen(true)}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-sm font-semibold tracking-wide shadow-xs transition-colors"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
          <span className="w-1.5 h-1.5 rounded-full bg-white ml-0.5"></span>
        </button>

        <div className="flex-1 flex items-center justify-center gap-1.5 bg-white border border-gray-200 px-3 py-2.5 rounded-lg shadow-2xs">
          <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="text-xs font-bold text-gray-700 focus:outline-none bg-transparent cursor-pointer pl-0.5 w-full text-center"
          >
            <option value="newest">Sort By: Newest</option>
            <option value="brand-asc">Brand (A-Z)</option>
            <option value="brand-desc">Brand (Z-A)</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* 2. MOBILE FILTER DRAWER MODULE */}
      <div
        className={`lg:hidden fixed inset-0 z-50 transition-visibility duration-300 ${isMobileFilterOpen ? 'visible' : 'invisible'
          }`}
      >
        <div
          onClick={() => setIsMobileFilterOpen(false)}
          className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${isMobileFilterOpen ? 'opacity-100' : 'opacity-0'
            }`}
        />
        <div
          className={`absolute top-0 left-0 bottom-0 w-[280px] max-w-[85vw] bg-white p-5 flex flex-col space-y-5 shadow-2xl transition-transform duration-300 ease-in-out overflow-y-auto ${isMobileFilterOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
        >
          {renderFilterContent()}
        </div>
      </div>

      {/* Main Framework Grid Setup */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full min-h-0 mt-3 lg:mt-0">

        {/* DESKTOP PERMANENT SIDEBAR */}
        <div className="hidden lg:flex lg:col-span-1 h-full overflow-y-auto flex-col space-y-5 border border-gray-100 rounded-xl p-5 bg-white shadow-xs" style={{ scrollbarWidth: 'thin' }}>
          {renderFilterContent()}
        </div>

        {/* MAIN GRID GALLERY DISPLAY AREA */}
        <div className="lg:col-span-3 h-full flex flex-col min-h-0 space-y-4">

          {/* Top Counter Header */}
          <div className="hidden lg:flex shrink-0 justify-between items-center bg-gray-50/40 border border-gray-100 rounded-xl p-3 px-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-medium">
                <span className="font-bold text-gray-800">{pagination.total}</span> {pagination.total === 1 ? 'product' : 'products'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-white border border-gray-200 px-3 py-1.5 rounded-lg shadow-2xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="text-xs font-bold text-gray-700 focus:outline-none bg-transparent cursor-pointer pl-0.5"
              >
                <option value="newest">Newest First</option>
                <option value="brand-asc">Brand (A-Z)</option>
                <option value="brand-desc">Brand (Z-A)</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="shrink-0 flex items-center gap-2 rounded-xl bg-red-50 p-4 border border-red-200 text-sm font-medium text-red-800">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p>{errorMsg}</p>
            </div>
          )}

          {/* Product Gallery Grid (Using dynamic grid layout string) */}
          <div ref={galleryRef} className="flex-1 overflow-y-auto pr-1 pb-16" style={{ scrollbarWidth: 'thin' }}>
            {loading ? (
              <div className={gridLayoutClass}>
                {[...Array(6)].map((_, index) => (
                  <ProductCardSkeleton key={index} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="bg-white rounded-xl border border-dashed border-gray-200 py-20 text-center text-gray-400 text-xs font-medium">
                No products found. Try changing your search or filters.
              </div>
            ) : (
              <div className={gridLayoutClass}>
                {products.map((product, index) => {
                  const id = product._id || product.id;
                  const isSoldOut = product.stock <= 0;
                  const displayName = getDisplayProductName(product.name);

                  return (
                    <div
                      key={`${id ?? 'product'}-${index}`}
                      className="text-gray-700 cursor-pointer flex flex-col group border border-gray-200/70 rounded-xl p-3.5 bg-white hover:shadow-md hover:border-gray-300/80 transition-all duration-300 relative"
                      onClick={(event) => {
                        // Keep the cart and wishlist actions independent from
                        // opening the product details page.
                        if (event.target.closest('button, a')) return;
                        navigate(`/product-details/${id}`);
                      }}
                    >
                      {/* Media Image Viewport */}
                      <div className="overflow-hidden bg-white rounded-lg aspect-square relative flex items-center justify-center group/image">
                        <ProductImageSlider
                          images={product.images}
                          isSoldOut={isSoldOut}
                          altText={displayName}
                          productId={id}
                        />

                        {/* Floating Action Menu Overlay */}
                        {!isSoldOut && (
                          <div className="hidden sm:flex absolute inset-0 bg-black/15 opacity-0 group-hover/image:opacity-100 transition-opacity duration-300 items-center justify-center gap-2 z-20 rounded-lg">
                            <Link
                              to={`/product-details/${id}`}
                              className="p-2 bg-white rounded-full shadow-md text-gray-700 hover:text-rose-800 hover:scale-110 transition duration-200"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
                            <button
                              onClick={(e) => handleAddToCart(e, id, product.name)}
                              className="hidden sm:inline-flex p-2 bg-rose-800 rounded-full shadow-md text-white hover:bg-rose-900 hover:scale-110 transition duration-200 cursor-pointer"
                              aria-label="Add product to cart"
                            >
                              <ShoppingCart className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => handleAddToWishlist(e, id)}
                              className="p-2 bg-white rounded-full shadow-md text-gray-700 hover:text-rose-500 hover:scale-110 transition duration-200 cursor-pointer"
                              aria-label="Add product to wishlist"
                            >
                              <Heart className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {/* Out of Stock Indicator */}
                        {isSoldOut && (
                          <span className="absolute top-4 left-4 bg-red-600 text-white text-[10px] font-bold px-2.5 py-1 rounded shadow-md tracking-wider uppercase z-10">
                            Sold Out
                          </span>
                        )}
                      </div>

                      {/* Details */}
                      <div className="flex flex-col text-left mt-4 space-y-1">
                        <h3 className="text-xs sm:text-[13px] font-semibold text-gray-800 line-clamp-2 leading-tight group-hover:text-rose-800 transition-colors duration-150 min-h-[2.25rem]">
                          <Link to={`/product-details/${id}`} className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-700">
                          {displayName}
                          </Link>
                        </h3>
                        <div className="flex items-baseline gap-1.5 pt-1">
                          <span className="text-xs sm:text-sm font-extrabold text-red-600">
                            {formatPrice(product.price)}
                          </span>
                          {product.oldPrice && (
                            <span className="text-[11px] text-gray-400 line-through font-medium">
                              {formatPrice(product.oldPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {pagination.totalPages > 1 && (
              <div className="mt-4">
                <PaginationControls
                  page={page}
                  limit={PAGE_SIZE}
                  total={pagination.total}
                  totalPages={pagination.totalPages}
                  onPageChange={goToPage}
                  loading={loading}
                />
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
