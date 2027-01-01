const PROMOTION_FLAGS = ["newArrival", "isDealOfTheWeek", "isSpeedShopping", "isBestSelling"];

// Reads the promotion fields of a product form. Fields that were not sent are left
// out, so an update never switches off something the form did not mention.
export const readPromotions = (body, price) => {
  const promotions = {};
  for (const flag of PROMOTION_FLAGS) {
    if (body[flag] !== undefined) promotions[flag] = body[flag] === true || body[flag] === "true";
  }
  if (body.oldPrice !== undefined) {
    promotions.oldPrice = Number(body.oldPrice) || null; // empty or 0 removes the discount
    if (promotions.oldPrice !== null && promotions.oldPrice <= price) {
      return { error: "The old price must be higher than the current price." };
    }
  }
  return { promotions };
};
