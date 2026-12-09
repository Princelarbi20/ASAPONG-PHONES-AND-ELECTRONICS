
import React, {
  useState,
  useEffect,
  useCallback,
  useRef
} from 'react';

import {
  Link,
  useOutletContext,
  useNavigate
} from 'react-router-dom';

import axiosInstance, {
  optimizeProductImageUrl,
  resolveApiAssetUrl
} from '@/lib/axios';

import { getProducts } from '@/lib/productApi';

import {
  AlertCircle,
  ArrowUpDown,
  Eye,
  ShoppingCart,
  Heart,
  SlidersHorizontal,
  Tag,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

import { formatPrice } from '@/lib/utils';
import { useSelector, useDispatch } from 'react-redux';
import { authAction } from '@/redux/store';

const PRODUCTS_PER_PAGE = 12;

const getDisplayProductName = (name) =>
  typeof name === 'string'
    ? name.replace(/^\s*the\s+/i, '').trim()
    : name;


// --------------------------------------------------
// PRODUCT IMAGE SLIDER
// --------------------------------------------------

function ProductImageSlider({
  images,
  isSoldOut,
  altText,
  productId
}) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const totalImages = Array.isArray(images)
    ? images.length
    : 0;

  const hasMultipleImages = totalImages > 1;

  const getSingleImageUrl = (imgStr) => {
    if (!imgStr || typeof imgStr !== 'string') {
      return 'https://placehold.co/600x400?text=No+Image';
    }

    if (
      imgStr.startsWith('http') ||
      imgStr.startsWith('data:')
    ) {
      return optimizeProductImageUrl(imgStr);
    }

    return optimizeProductImageUrl(
      resolveApiAssetUrl(imgStr.replace(/\\/g, '/'))
    );
  };

  useEffect(() => {
    setCurrentIndex(0);
  }, [productId]);

  useEffect(() => {
    if (!hasMultipleImages || isSoldOut) return;

    const stringHash = productId
      ? productId.split('').reduce(
          (acc, char) => acc + char.charCodeAt(0),
          0
        )
      : 0;

    const totalCalculatedTiming =
      5000 + (stringHash % 8) * 500;

    const slideTimer = setInterval(() => {
      setCurrentIndex((prevIndex) =>
        (prevIndex + 1) % totalImages
      );
    }, totalCalculatedTiming);

    return () => clearInterval(slideTimer);
  }, [
    hasMultipleImages,
    totalImages,
    isSoldOut,
    productId
  ]);

  return (
    <div className="w-full h-full relative overflow-hidden bg-white flex items-center justify-center">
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
              key={`${productId}-${idx}`}
              className="h-full w-full min-w-full shrink-0 flex items-center justify-center p-2"
              style={{
                width: '100%',
                minWidth: '100%'
              }}
            >
              <img
                className={`max-w-full max-h-full object-contain transition-opacity duration-300 ${
                  isSoldOut
                    ? 'opacity-60'
                    : 'group-hover/image:scale-105'
                }`}
                src={getSingleImageUrl(img)}
                alt={`${altText} view ${idx + 1}`}
                loading="lazy"
                decoding="async"
              />
            </div>
          ))
        ) : (
          <div
            className="w-full h-full min-w-full shrink-0 flex items-center justify-center p-2"
            style={{
              width: '100%',
              minWidth: '100%'
            }}
          >
            <img
              className={`max-w-full max-h-full object-contain ${
                isSoldOut ? 'opacity-60' : ''
              }`}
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


// --------------------------------------------------
// PRODUCT CARD SKELETON
// --------------------------------------------------

function ProductCardSkeleton() {
  return (
    <div className="flex flex-col group border border-gray-200/70 rounded-xl p-3.5 bg-white animate-pulse">
      <div className="bg-gray-200 rounded-lg aspect-square w-full"></div>

      <div className="flex flex-col text-left mt-4 space-y-2">
        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>

        <div className="flex items-baseline gap-1.5 pt-2">
          <div className="h-5 bg-gray-300 rounded w-1/4"></div>
        </div>
      </div>
    </div>
  );
}


// --------------------------------------------------
// RESPONSIVE GRID CONFIGURATION
// --------------------------------------------------

const mobileGridMap = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  'grid-cols-1': 'grid-cols-1',
  'grid-cols-2': 'grid-cols-2',
  'grid-cols-3': 'grid-cols-3',
  'grid-cols-4': 'grid-cols-4'
};

const tabletGridMap = {
  1: 'sm:grid-cols-1 md:grid-cols-1',
  2: 'sm:grid-cols-2 md:grid-cols-2',
  3: 'sm:grid-cols-2 md:grid-cols-3',
  4: 'sm:grid-cols-2 md:grid-cols-4',
  'md:grid-cols-2': 'sm:grid-cols-2 md:grid-cols-2',
  'md:grid-cols-3': 'sm:grid-cols-2 md:grid-cols-3',
  'md:grid-cols-4': 'sm:grid-cols-2 md:grid-cols-4'
};

const desktopGridMap = {
  1: 'xl:grid-cols-1',
  2: 'xl:grid-cols-2',
  3: 'xl:grid-cols-3',
  4: 'xl:grid-cols-4',
  'xl:grid-cols-2': 'xl:grid-cols-2',
  'xl:grid-cols-3': 'xl:grid-cols-3',
  'xl:grid-cols-4': 'xl:grid-cols-4'
};


// --------------------------------------------------
// CATEGORY GRID COMPONENT
// --------------------------------------------------

export default function CategoryGrid({
  categoryName,
  gridColsMobile = 2,
  gridColsTablet = 3,
  gridColsDesktop = 3
}) {
  const { globalSearchQuery } = useOutletContext() || {};

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const isLogin = useSelector(
    (state) => state.auth.isLogin
  );

  // Product data
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);

  // Sorting
  const [sortOrder, setSortOrder] = useState('newest');

  // Mobile filter drawer
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Price filters
  const [minPriceInput, setMinPriceInput] = useState('0');
  const [maxPriceInput, setMaxPriceInput] = useState('200000');

  const [activeMinPrice, setActiveMinPrice] = useState(0);
  const [activeMaxPrice, setActiveMaxPrice] = useState(200000);

  const [isDiscountedOnly, setIsDiscountedOnly] = useState(false);

  // Showroom filters
  const [activeShowroom, setActiveShowroom] = useState(
    'Explore our Products'
  );

  // Prevent outdated requests from replacing newer results
  const requestIdRef = useRef(0);

  // Grid classes
  const mobileClass =
    mobileGridMap[gridColsMobile] || 'grid-cols-2';

  const tabletClass =
    tabletGridMap[gridColsTablet] ||
    'sm:grid-cols-2 md:grid-cols-3';

  const desktopClass =
    desktopGridMap[gridColsDesktop] ||
    'xl:grid-cols-3';

  const gridLayoutClass =
    `grid ${mobileClass} ${tabletClass} ${desktopClass} gap-4`;

  const searchQuery = String(
    globalSearchQuery || ''
  ).trim();

  // --------------------------------------------------
  // FETCH PRODUCTS WITH SERVER-SIDE FILTERING
  // --------------------------------------------------

  const fetchProducts = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      setLoading(true);
      setErrorMsg('');

      const params = {
        page: currentPage,
        limit: PRODUCTS_PER_PAGE,
        summary: true,
        category:
          categoryName &&
          categoryName.toLowerCase() !== 'all'
            ? categoryName
            : undefined,
        search: searchQuery || undefined,
        minPrice: activeMinPrice,
        maxPrice: activeMaxPrice,
        discountedOnly: isDiscountedOnly ? 'true' : undefined,
        showroom:
          activeShowroom !== 'Explore our Products'
            ? activeShowroom
            : undefined,
        sortOrder
      };

      const response = await getProducts(params);

      // Ignore outdated requests
      if (requestId !== requestIdRef.current) return;

      const data = response.data;

      if (data && Array.isArray(data.products)) {
        setProducts(data.products);

        const pagination = data.pagination || {};

        const receivedTotal = Number(
          pagination.total ?? data.count ?? data.products.length
        );

        const receivedTotalPages = Number(
          pagination.totalPages ??
          Math.ceil(receivedTotal / PRODUCTS_PER_PAGE)
        );

        setTotalProducts(receivedTotal);
        setTotalPages(receivedTotalPages);

        // If products were deleted and the current page no longer exists,
        // move to the last available page.
        if (
          receivedTotalPages > 0 &&
          currentPage > receivedTotalPages
        ) {
          setCurrentPage(receivedTotalPages);
        }

        if (receivedTotalPages === 0) {
          setCurrentPage(1);
        }
      } else if (Array.isArray(data)) {
        setProducts(data);
        setTotalProducts(data.length);
        setTotalPages(1);
      } else {
        setProducts([]);
        setTotalProducts(0);
        setTotalPages(0);
      }
    } catch (error) {
      if (requestId !== requestIdRef.current) return;

      console.error(
        `Error fetching products for ${categoryName}:`,
        error
      );

      setErrorMsg(
        error.response?.data?.message ||
        'Unable to access catalog collections at this moment.'
      );

      setProducts([]);
      setTotalProducts(0);
      setTotalPages(0);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [
    categoryName,
    searchQuery,
    currentPage,
    activeMinPrice,
    activeMaxPrice,
    isDiscountedOnly,
    activeShowroom,
    sortOrder
  ]);

  useEffect(() => {
    fetchProducts();

    return () => {
      requestIdRef.current += 1;
    };
  }, [fetchProducts]);

  // When external search or category changes, restart at page one.
  useEffect(() => {
    setCurrentPage(1);
  }, [categoryName, searchQuery]);

  // --------------------------------------------------
  // FILTER HANDLERS
  // --------------------------------------------------

  const handleApplyPriceFilter = () => {
    const min = Number(minPriceInput);
    const max = Number(maxPriceInput);

    if (
      !Number.isFinite(min) ||
      !Number.isFinite(max) ||
      min < 0 ||
      max < 0 ||
      min > max
    ) {
      setErrorMsg(
        'Please enter a valid price range. Minimum price cannot exceed maximum price.'
      );
      return;
    }

    setActiveMinPrice(min);
    setActiveMaxPrice(max);
    setCurrentPage(1);
    setIsMobileFilterOpen(false);
  };

  const handleDiscountChange = (checked) => {
    setIsDiscountedOnly(checked);
    setCurrentPage(1);

    if (window.innerWidth < 1024) {
      setIsMobileFilterOpen(false);
    }
  };

  const handleShowroomChange = (tag) => {
    setActiveShowroom(tag);
    setCurrentPage(1);

    if (window.innerWidth < 1024) {
      setIsMobileFilterOpen(false);
    }
  };

  const handleSortChange = (value) => {
    setSortOrder(value);
    setCurrentPage(1);
  };

  // --------------------------------------------------
  // PAGINATION HANDLERS
  // --------------------------------------------------

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage((page) => page - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage((page) => page + 1);
    }
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // --------------------------------------------------
  // ADD TO CART
  // --------------------------------------------------

  const handleAddToCart = async (e, productId) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isLogin) {
      alert('You must be logged in to add items to your cart.');
      navigate('/auth/login');
      return;
    }

    try {
      const { data } = await axiosInstance.post(
        '/add-to-cart',
        {
          productId,
          quantity: 1
        }
      );

      alert('Product added to cart successfully!');

      dispatch(authAction.setCart(data.cart));
    } catch (error) {
      console.error('Error adding product to cart:', error);

      alert(
        error.response?.data?.message ||
        'Failed to add product to cart.'
      );
    }
  };

  // --------------------------------------------------
  // ADD TO WISHLIST
  // --------------------------------------------------

  const handleAddToWishlist = (e, productId) => {
    e.preventDefault();
    e.stopPropagation();

    console.log(`Add item ${productId} to user wishlist`);
  };

  // --------------------------------------------------
  // PRODUCT COUNTER
  // --------------------------------------------------

  const showingFrom =
    totalProducts === 0
      ? 0
      : (currentPage - 1) * PRODUCTS_PER_PAGE + 1;

  const showingTo = Math.min(
    currentPage * PRODUCTS_PER_PAGE,
    totalProducts
  );

  // --------------------------------------------------
  // FILTER CONTENT
  // --------------------------------------------------

  const RenderFilterContent = () => (
    <>
      <div className="flex items-center justify-between border-b border-gray-100 pb-3 shrink-0">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-rose-800" />

          <h2 className="text-base font-extrabold text-gray-900 uppercase tracking-wide">
            Filters
          </h2>
        </div>

        <button
          onClick={() => setIsMobileFilterOpen(false)}
          className="lg:hidden p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* PRICE RANGE */}

      <div className="space-y-3 shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>

          <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
            Price Range
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Min
            </label>

            <div className="flex items-center border border-gray-200 rounded-lg px-2.5 py-1.5 bg-gray-50/50">
              <span className="text-xs text-gray-400 font-medium mr-1">
                ₵
              </span>

              <input
                type="number"
                min="0"
                value={minPriceInput}
                onChange={(e) => setMinPriceInput(e.target.value)}
                className="w-full text-xs font-semibold bg-transparent focus:outline-none text-gray-700"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Max
            </label>

            <div className="flex items-center border border-gray-200 rounded-lg px-2.5 py-1.5 bg-gray-50/50">
              <span className="text-xs text-gray-400 font-medium mr-1">
                ₵
              </span>

              <input
                type="number"
                min="0"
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
          <span className="text-rose-800 font-medium">
            Active:
          </span>

          <span className="font-bold text-rose-900">
            ₵{activeMinPrice} – ₵{activeMaxPrice}
          </span>
        </div>
      </div>

      {/* DISCOUNT FILTER */}

      <div className="flex items-center justify-between border-t border-b border-gray-100 py-4 shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-rose-50 rounded-lg text-rose-800">
            <Tag className="w-3.5 h-3.5" />
          </div>

          <span className="text-xs font-bold text-gray-700">
            Discounted Only
          </span>
        </div>

        <label className="relative inline-flex items-center cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isDiscountedOnly}
            onChange={(e) =>
              handleDiscountChange(e.target.checked)
            }
            className="sr-only peer"
          />

          <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-800"></div>
        </label>
      </div>

      {/* SHOWROOM FILTERS */}

      <div className="space-y-3 shrink-0 pb-6">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>

          <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
            Showrooms
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            'Deals of the week',
            'Speed Shopping',
            'Explore our Products',
            'Best selling'
          ].map((tag) => (
            <button
              key={tag}
              onClick={() => handleShowroomChange(tag)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all duration-200 ${
                activeShowroom === tag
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

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="max-w-[1440px] mx-auto p-4 md:p-6 font-sans antialiased text-gray-900 bg-white h-[calc(100vh-80px)] flex flex-col overflow-hidden relative">

      {/* MOBILE TOP CONTROLS */}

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
            onChange={(e) =>
              handleSortChange(e.target.value)
            }
            className="text-xs font-bold text-gray-700 focus:outline-none bg-transparent cursor-pointer pl-0.5 w-full text-center"
          >
            <option value="newest">Sort By: Newest</option>
            <option value="asc">Brand (A-Z)</option>
            <option value="desc">Brand (Z-A)</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* MOBILE FILTER DRAWER */}

      <div
        className={`lg:hidden fixed inset-0 z-50 transition-visibility duration-300 ${
          isMobileFilterOpen ? 'visible' : 'invisible'
        }`}
      >
        <div
          onClick={() => setIsMobileFilterOpen(false)}
          className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${
            isMobileFilterOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div
          className={`absolute top-0 left-0 bottom-0 w-[280px] max-w-[85vw] bg-white p-5 flex flex-col space-y-5 shadow-2xl transition-transform duration-300 ease-in-out overflow-y-auto ${
            isMobileFilterOpen
              ? 'translate-x-0'
              : '-translate-x-full'
          }`}
        >
          <RenderFilterContent />
        </div>
      </div>

      {/* MAIN GRID */}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full min-h-0 mt-3 lg:mt-0">

        {/* DESKTOP FILTER SIDEBAR */}

        <div
          className="hidden lg:flex lg:col-span-1 h-full overflow-y-auto flex-col space-y-5 border border-gray-100 rounded-xl p-5 bg-white shadow-xs"
          style={{ scrollbarWidth: 'thin' }}
        >
          <RenderFilterContent />
        </div>

        {/* PRODUCT GALLERY */}

        <div className="lg:col-span-3 h-full flex flex-col min-h-0 space-y-4">

          {/* PRODUCT COUNTER AND DESKTOP SORT */}

          <div className="hidden lg:flex shrink-0 justify-between items-center bg-gray-50/40 border border-gray-100 rounded-xl p-3 px-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-medium">
                Showing{' '}
                <span className="font-bold text-gray-800">
                  {showingFrom}–{showingTo}
                </span>{' '}
                of {totalProducts}
              </span>

              <span className="text-[10px] font-extrabold text-rose-800 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-md uppercase tracking-wide">
                Filtered
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-white border border-gray-200 px-3 py-1.5 rounded-lg shadow-2xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />

              <select
                value={sortOrder}
                onChange={(e) =>
                  handleSortChange(e.target.value)
                }
                className="text-xs font-bold text-gray-700 focus:outline-none bg-transparent cursor-pointer pl-0.5"
              >
                <option value="newest">Newest First</option>
                <option value="asc">Brand (A-Z)</option>
                <option value="desc">Brand (Z-A)</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* MOBILE PRODUCT COUNT */}

          <div className="lg:hidden flex justify-between items-center text-xs text-gray-500 px-1">
            <span>
              Showing {showingFrom}–{showingTo} of {totalProducts}
            </span>
          </div>

          {/* ERROR MESSAGE */}

          {errorMsg && (
            <div className="shrink-0 flex items-center gap-2 rounded-xl bg-red-50 p-4 border border-red-200 text-sm font-medium text-red-800">
              <AlertCircle className="w-5 h-5 shrink-0" />

              <p>{errorMsg}</p>
            </div>
          )}

          {/* PRODUCT GRID */}

          <div
            className="flex-1 overflow-y-auto pr-1 pb-4"
            style={{ scrollbarWidth: 'thin' }}
          >
            {loading ? (
              <div className={gridLayoutClass}>
                {[...Array(6)].map((_, index) => (
                  <ProductCardSkeleton key={index} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="bg-white rounded-xl border border-dashed border-gray-200 py-20 text-center text-gray-400 text-xs font-medium">
                No products found matching your filters.
              </div>
            ) : (
              <div className={gridLayoutClass}>
                {products.map((product, index) => {
                  const id = product._id || product.id;

                  const isSoldOut = product.stock <= 0;

                  const displayName =
                    getDisplayProductName(product.name);

                  return (
                    <div
                      key={`${id ?? 'product'}-${index}`}
                      className="text-gray-700 cursor-pointer flex flex-col group border border-gray-200/70 rounded-xl p-3.5 bg-white hover:shadow-md hover:border-gray-300/80 transition-all duration-300 relative"
                      onClick={(event) => {
                        if (
                          event.target.closest('button, a')
                        ) {
                          return;
                        }

                        navigate(`/product-details/${id}`);
                      }}
                    >

                      {/* PRODUCT IMAGE */}

                      <div className="overflow-hidden bg-white rounded-lg aspect-square relative flex items-center justify-center group/image">
                        <ProductImageSlider
                          images={product.images}
                          isSoldOut={isSoldOut}
                          altText={displayName}
                          productId={id}
                        />

                        {/* PRODUCT ACTIONS */}

                        {!isSoldOut && (
                          <div className="hidden sm:flex absolute inset-0 bg-black/15 opacity-0 group-hover/image:opacity-100 transition-opacity duration-300 items-center justify-center gap-2 z-20 rounded-lg">

                            <Link
                              to={`/product-details/${id}`}
                              className="p-2 bg-white rounded-full shadow-md text-gray-700 hover:text-rose-800 hover:scale-110 transition duration-200"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>

                            <button
                              onClick={(e) =>
                                handleAddToCart(e, id)
                              }
                              className="hidden sm:inline-flex p-2 bg-rose-800 rounded-full shadow-md text-white hover:bg-rose-900 hover:scale-110 transition duration-200 cursor-pointer"
                              aria-label="Add product to cart"
                            >
                              <ShoppingCart className="w-4 h-4" />
                            </button>

                            <button
                              onClick={(e) =>
                                handleAddToWishlist(e, id)
                              }
                              className="p-2 bg-white rounded-full shadow-md text-gray-700 hover:text-rose-500 hover:scale-110 transition duration-200 cursor-pointer"
                              aria-label="Add product to wishlist"
                            >
                              <Heart className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {/* SOLD OUT */}

                        {isSoldOut && (
                          <span className="absolute top-4 left-4 bg-red-600 text-white text-[10px] font-bold px-2.5 py-1 rounded shadow-md tracking-wider uppercase z-10">
                            Sold Out
                          </span>
                        )}
                      </div>

                      {/* PRODUCT DETAILS */}

                      <div className="flex flex-col text-left mt-4 space-y-1">
                        <h3 className="text-xs sm:text-[13px] font-semibold text-gray-800 line-clamp-2 leading-tight group-hover:text-rose-800 transition-colors duration-150 min-h-[2.25rem]">
                          <Link
                            to={`/product-details/${id}`}
                            className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-700"
                          >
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

            {/* PAGINATION */}

            {!loading && totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-2 py-8">

                <button
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1}
                  className="flex items-center gap-1 px-4 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1
                )
                  .filter((page) => {
                    return (
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - currentPage) <= 2
                    );
                  })
                  .reduce((result, page, index, pages) => {
                    if (
                      index > 0 &&
                      page - pages[index - 1] > 1
                    ) {
                      result.push('ellipsis-' + page);
                    }

                    result.push(page);
                    return result;
                  }, [])
                  .map((page) => {
                    if (typeof page === 'string') {
                      return (
                        <span
                          key={page}
                          className="px-2 text-gray-400"
                        >
                          ...
                        </span>
                      );
                    }

                    return (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        aria-current={
                          currentPage === page ? 'page' : undefined
                        }
                        className={`min-w-10 px-3 py-2 rounded-lg border text-sm font-semibold transition ${
                          currentPage === page
                            ? 'bg-rose-800 text-white border-rose-800'
                            : 'border-gray-200 text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {page}
                      </button>
                    );
                  })}

                <button
                  onClick={handleNextPage}
                  disabled={currentPage >= totalPages}
                  className="flex items-center gap-1 px-4 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
