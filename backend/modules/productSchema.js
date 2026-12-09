
import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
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

    oldPrice: {
      type: Number,
      min: 0,
      max: 100000000,
      default: null
    },

    category: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
      index: true
    },

    subcategory: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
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
      {
        type: String,
        maxlength: 2048
      }
    ],

    imagePublicIds: [
      {
        type: String,
        maxlength: 255
      }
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
      ref: "ShopRequest",
      required: true,
      trim: true,
      maxlength: 120
    },

    newArrival: {
      type: Boolean,
      default: false
    },

    isBestSelling: {
      type: Boolean,
      default: false
    },

    isDealOfTheWeek: {
      type: Boolean,
      default: false
    },

    isSpeedShopping: {
      type: Boolean,
      default: false
    },

    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING"
    },

    specifications: [
      {
        key: {
          type: String,
          required: true,
          trim: true,
          minlength: 1,
          maxlength: 100
        },

        value: {
          type: String,
          required: true,
          trim: true,
          maxlength: 1000
        }
      }
    ]
  },
  {
    timestamps: true
  }
);

// Catalog sorting index
productSchema.index({
  createdAt: -1,
  _id: -1
});

// Category and catalog sorting index
productSchema.index({
  category: 1,
  createdAt: -1,
  _id: -1
});

// Price sorting index
productSchema.index({
  price: 1,
  _id: 1
});

// Specifications lookup index
productSchema.index({
  category: 1,
  "specifications.key": 1,
  "specifications.value": 1
});

export const Product = mongoose.model(
  "Product",
  productSchema
);
