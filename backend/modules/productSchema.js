import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 120
    },
    description: { 
        type: String,
        required: true,
        trim: true,
        maxlength: 5000
    },
    price: { 
        type: Number,
        required: true,
        min: 0,
        max: 100000000,
        validate: {
            validator: Number.isInteger,
            message: "Product price must be a whole number."
        }
    },
    category: { 
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 100,
        index: true 
    },
    brand: {              
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 100
    },
    stock: {
        type: Number,
        required: true,
        default: 0,
        min: 0,
        max: 1000000,
        validate: Number.isInteger
    },
    images: [ 
        { type: String, maxlength: 2048 }
    ],
    imagePublicIds: [
        { type: String, maxlength: 255 }
    ],
    rating: {             
        type: Number,
        required: true,
        min: 1,
        max: 5,
        validate: Number.isFinite,
        default: 1
    },
    shop: {
        type: String,
        ref: 'ShopRequest', 
        required: true,
        trim: true,
        maxlength: 120
    },
    // The dealer account that owns this product; missing on the shop's own products.
    // Ownership is checked with this, never with the shop name above.
    dealerId: { type: mongoose.Schema.Types.ObjectId, ref: 'ShopRequest' },
    newArrival:{
        type: Boolean,
    },
    // The price before a discount; null or missing means no discount.
    oldPrice: {
        type: Number,
        min: 0,
        max: 100000000
    },
    isDealOfTheWeek: { type: Boolean },
    isSpeedShopping: { type: Boolean },
    isBestSelling: { type: Boolean },
    status: {
        type: String,
        enum: ["PENDING", "APPROVED", "REJECTED"],
        default: "PENDING" 
    },
    specifications: [
        {
            key: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
            value: { type: String, required: true, trim: true, maxlength: 1000 }
        }
    ]
}, {
    timestamps: true
});

// Case-insensitive matching ("phones" = "Phones") that can still use an index.
// Queries must pass this same collation for MongoDB to pick the index below.
export const CATEGORY_COLLATION = Object.freeze({ locale: "en", strength: 2 });

// Supports the default newest-first catalog sort, with and without a category.
productSchema.index({ createdAt: -1, _id: -1 });
productSchema.index({ dealerId: 1, createdAt: -1, _id: -1 });
// Category pages: approved products of one category, newest first or by price.
productSchema.index(
    { category: 1, status: 1, createdAt: -1, _id: -1 },
    { name: "category_status_newest", collation: CATEGORY_COLLATION }
);
productSchema.index(
    { category: 1, status: 1, price: 1, _id: 1 },
    { name: "category_status_price", collation: CATEGORY_COLLATION }
);
productSchema.index({ category: 1, "specifications.key": 1, "specifications.value": 1 });

export const Product = mongoose.model("Product", productSchema);
