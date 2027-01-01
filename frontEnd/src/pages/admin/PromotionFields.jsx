import React from 'react';
import { PROMOTION_FLAGS } from './promotions';

const THEMES = {
  dark: {
    text: 'text-slate-300',
    hint: 'text-slate-500',
    input: 'bg-slate-950 border-slate-800 text-white placeholder-slate-600 focus:border-indigo-500',
  },
  light: {
    text: 'text-gray-600',
    hint: 'text-gray-400',
    input: 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500',
  },
};

// Old price and shop sections, shared by the add and edit product forms.
const PromotionFields = ({ formData, onChange, theme = 'light' }) => {
  const style = THEMES[theme];
  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="oldPrice" className={`block text-xs font-medium mb-1 ${style.text}`}>Old Price (GH₵) - optional</label>
        <input
          id="oldPrice"
          type="number"
          name="oldPrice"
          min={(Number(formData.price) || 0) + 1}
          max="100000000"
          step="1"
          value={formData.oldPrice}
          onChange={onChange}
          placeholder="Leave empty for no discount"
          className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none transition-colors ${style.input}`}
        />
        <p className={`mt-1 text-[11px] ${style.hint}`}>The price before the discount. It shows crossed out and must be higher than the price.</p>
      </div>

      <fieldset>
        <legend className={`text-xs font-medium mb-2 ${style.text}`}>Show this product in</legend>
        <div className="grid grid-cols-2 gap-2">
          {PROMOTION_FLAGS.map(({ name, label }) => (
            <label key={name} className={`flex items-center gap-2 text-xs font-medium cursor-pointer ${style.text}`}>
              <input type="checkbox" name={name} checked={formData[name]} onChange={onChange} className="w-4 h-4 cursor-pointer" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
};

export default PromotionFields;
