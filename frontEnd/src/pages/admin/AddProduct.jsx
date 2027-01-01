import React, { useState, useEffect } from 'react';
import axiosInstance from '../../lib/axios';
import { toSpecificationsArray } from './homeCategoryConfig';
import { ACCESSORY_SPECIFIC, CATEGORY_CONFIG, getSpecOptions } from './productFormConfig';
import PromotionFields from './PromotionFields';
import { appendPromotions, getPromotionValues } from './promotions';
import { X, Upload, Star } from 'lucide-react';

export default function AddProduct({ onClose, onRefresh, productToEdit }) {
  const isEditMode = !!productToEdit;

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    category: 'Television',
    brand: '',
    rating: '1',
    ...getPromotionValues()
  });

  const [dynamicSpecs, setDynamicSpecs] = useState({});
  const [selectedImages, setSelectedImages] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRendered, setIsRendered] = useState(false);

  // Synchronized mapping system hooks for edit triggers
  useEffect(() => {
    if (isEditMode && productToEdit) {
      setFormData({
        name: productToEdit.name || '',
        description: productToEdit.description || '',
        price: Math.round(Number(productToEdit.price) || 0),
        stock: productToEdit.stock || '',
        category: productToEdit.category || 'Television',
        brand: productToEdit.brand || '',
        rating: String(productToEdit.rating || '1'),
        ...getPromotionValues(productToEdit)
      });

      if (productToEdit.specifications && Array.isArray(productToEdit.specifications)) {
        const savedSpecs = {};
        productToEdit.specifications.forEach(item => {
          savedSpecs[item.key] = item.value;
        });
        setDynamicSpecs(savedSpecs);
      }
    } else {
      const currentCategory = formData.category || 'Television';
      const availableBrands = CATEGORY_CONFIG[currentCategory]?.brands || [];
      setFormData(prev => ({ ...prev, brand: availableBrands[0] || '' }));
    }
  }, [productToEdit, isEditMode, formData.category]);

  // Start every spec blank so nothing untrue is published. Only accessories use the
  // "brand" to choose their fields, so other categories keep what was typed.
  const specFieldGroup = formData.category === 'Accessories' ? `Accessories/${formData.brand}` : formData.category;
  useEffect(() => {
    if (!isEditMode) setDynamicSpecs({});
  }, [specFieldGroup, isEditMode]);

  useEffect(() => {
    const frameTimer = setTimeout(() => setIsRendered(true), 10);
    return () => clearTimeout(frameTimer);
  }, []);

  const handleClosePanel = () => {
    setIsRendered(false);
    setTimeout(() => onClose(), 250);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === 'category') {
      const fallbackBrand = CATEGORY_CONFIG[value]?.brands[0] || '';
      setFormData(prev => ({ ...prev, category: value, brand: fallbackBrand }));
      return;
    }

    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
  };

  const handleSpecChange = (field, value) => {
    setDynamicSpecs(prev => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const maxFiles = isEditMode ? 6 : 16;
      if (files.length > maxFiles || files.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024)) {
        setErrorMsg(`Choose up to ${maxFiles} JPEG, PNG, or WebP images (5 MB maximum each).`);
        e.target.value = '';
        return;
      }
      setErrorMsg('');
      setSelectedImages(files);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      const data = new FormData();
      data.append('name', formData.name);
      data.append('description', formData.description);
      data.append('category', formData.category);
      data.append('brand', formData.brand);
      data.append('price', Math.round(Number(formData.price) || 0));
      data.append('stock', parseInt(formData.stock, 10) || 0);
      data.append('rating', parseInt(formData.rating, 10) || 1);
      appendPromotions(data, formData);
      data.append('shopId', 'STARTECH');

      data.append('specifications', JSON.stringify(toSpecificationsArray(dynamicSpecs)));

      selectedImages.forEach((image) => {
        data.append('images', image);
      });

      const endpoint = isEditMode
        ? `/products-update/${productToEdit._id}`
        : '/products';

      await axiosInstance({
        method: isEditMode ? 'put' : 'post',
        url: endpoint,
        data: data,
      });

      alert(isEditMode ? 'Product updated successfully!' : 'Product published successfully!');
      onRefresh();
      handleClosePanel();
    } catch (err) {
      console.error('Error handling product database commit:', err);
      setErrorMsg(err.response?.data?.message || 'Transaction compilation fault. Review backend logs.');
    } finally {
      setIsLoading(false);
    }
  };

  const currentBrands = CATEGORY_CONFIG[formData.category]?.brands || [];
  const currentFields = formData.category === 'Accessories'
    ? (ACCESSORY_SPECIFIC[formData.brand] || [])
    : (CATEGORY_CONFIG[formData.category]?.fields || []);

  return (
    <div className="fixed inset-0 z-50 flex justify-end select-none overflow-hidden">
      <div
        className={`fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ease-in-out ${isRendered ? 'opacity-100' : 'opacity-0'}`}
        onClick={handleClosePanel}
      />

      <div
        className={`relative w-full sm:w-[min(92vw,42rem)] lg:w-[35%] bg-slate-900 border-l border-slate-800 text-white h-[100dvh] shadow-2xl flex flex-col p-4 sm:p-6 z-10 transform transition-transform duration-300 ease-out ${isRendered ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <button
          type="button"
          onClick={handleClosePanel}
          className="absolute top-5 right-5 text-slate-400 hover:text-white transition-colors focus:outline-none cursor-pointer"
          aria-label="Close form drawer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-4 sm:mb-6 shrink-0 pr-8">
          <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
            {isEditMode ? 'Modify Item Specifications' : 'Create New Product'}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {isEditMode ? 'Review or modify data properties directly' : 'Select operational parameter tags below to publish items'}
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 text-sm font-medium text-red-400 bg-red-950/40 p-2.5 border border-red-900 rounded-lg text-center shrink-0">
            {errorMsg}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 pb-6 space-y-4 sm:space-y-6 custom-sidebar-scrollbar"
        >
          <style dangerouslySetInnerHTML={{
            __html: `
            form.custom-sidebar-scrollbar::-webkit-scrollbar { display: none !important; width: 0px !important; }
            form.custom-sidebar-scrollbar { scrollbar-width: none; -ms-overflow-style: none; }
            @media (min-width: 1024px) {
              form.custom-sidebar-scrollbar::-webkit-scrollbar { display: block !important; width: 4px !important; }
              form.custom-sidebar-scrollbar { scrollbar-width: thin; scrollbar-color: #4f46e5 #0f172a; }
              form.custom-sidebar-scrollbar::-webkit-scrollbar-track { background: #0f172a; }
              form.custom-sidebar-scrollbar::-webkit-scrollbar-thumb { background: #4f46e5; border-radius: 10px; }
              form.custom-sidebar-scrollbar::-webkit-scrollbar-thumb:hover { background: #6366f1; }
            }
          `}} />

          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 border-b border-slate-800 pb-2">
              Core Item Details
            </h4>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Product Name</label>
              <input
                type="text"
                name="name"
                required
                maxLength={120}
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Samsung Galaxy S25 Ultra"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                >
                  {Object.keys(CATEGORY_CONFIG).map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Brand</label>
                <select
                  name="brand"
                  value={formData.brand}
                  onChange={handleChange}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                >
                  {currentBrands.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Price (GH₵)</label>
                <input
                  type="number"
                  name="price"
                  required
                  min="0"
                  max="100000000"
                  step="1"
                  value={formData.price}
                  onChange={handleChange}
                  placeholder="0"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Stock Qty</label>
                <input
                  type="number"
                  name="stock"
                  required
                  min="0"
                  max="1000000"
                  step="1"
                  value={formData.stock}
                  onChange={handleChange}
                  placeholder="0"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Star Rating</label>
                <div className="relative">
                  <select
                    name="rating"
                    value={formData.rating}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-amber-400 font-semibold focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer appearance-none"
                  >
                    {[1, 2, 3, 4, 5].map((num) => (
                      <option key={num} value={num}>{num} Star{num > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400 absolute right-3 top-2.5 pointer-events-none" />
                </div>
              </div>
            </div>

            <PromotionFields formData={formData} onChange={handleChange} theme="dark" />

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
              <textarea
                name="description"
                rows="3"
                required
                maxLength={5000}
                value={formData.description}
                onChange={handleChange}
                placeholder="Detailed hardware summary or feature highlights..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
              />
            </div>
          </div>

          {currentFields.length > 0 && (
            <div className="space-y-4 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 border-b border-slate-800 pb-2">
                Technical Specifications
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentFields.map((field) => (
                  <div key={field}>
                    <label className="block text-xs font-medium text-slate-300 mb-1 truncate">{field}</label>
                    <input
                      type="text"
                      list={`add-spec-${field}`}
                      value={dynamicSpecs[field] || ''}
                      onChange={(e) => handleSpecChange(field, e.target.value)}
                      placeholder={`Enter ${field.toLowerCase()}`}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                    <datalist id={`add-spec-${field}`}>
                      {getSpecOptions(formData.category, field).map((option) => <option key={option} value={option} />)}
                    </datalist>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 border-b border-slate-800 pb-2">
              Product Images Gallery
            </h4>

            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-800 hover:border-indigo-500 bg-slate-950/50 rounded-xl p-6 cursor-pointer transition-colors group">
              <Upload className="w-6 h-6 text-slate-500 group-hover:text-indigo-400 mb-2 transition-colors" />
              <span className="text-xs font-medium text-slate-300">Click to upload image files</span>
              <span className="text-[10px] text-slate-500 mt-0.5">Supports PNG, JPG, WEBP (Multiple allowed)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {selectedImages.length > 0 && (
              <div className="text-xs text-slate-400 bg-slate-950 p-3 rounded-lg border border-slate-800 flex items-center justify-between">
                <span>{selectedImages.length} image file(s) selected for upload</span>
                <span className="text-indigo-400 font-semibold">Ready</span>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-800 flex gap-3">
            <button
              type="button"
              onClick={handleClosePanel}
              className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2.5 rounded-lg transition-colors shadow-lg shadow-indigo-600/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
            >
              {isLoading ? 'Saving Item...' : (isEditMode ? 'Save Changes' : 'Publish Product')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
