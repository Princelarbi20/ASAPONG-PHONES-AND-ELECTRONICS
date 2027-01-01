export const PROMOTION_FLAGS = [
  { name: 'newArrival', label: 'New Arrivals' },
  { name: 'isDealOfTheWeek', label: 'Deals of the week' },
  { name: 'isSpeedShopping', label: 'Speed Shopping' },
  { name: 'isBestSelling', label: 'Best selling' },
];

// Form values for a saved product, or empty ones for a new product.
export const getPromotionValues = (product) => ({
  oldPrice: product?.oldPrice || '',
  ...Object.fromEntries(PROMOTION_FLAGS.map(({ name }) => [name, product?.[name] === true])),
});

export const appendPromotions = (data, formData) => {
  data.append('oldPrice', formData.oldPrice);
  PROMOTION_FLAGS.forEach(({ name }) => data.append(name, formData[name]));
};
