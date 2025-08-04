import mongoose from "mongoose";
const { Schema } = mongoose;

// Product Cache Schema

const productCacheSchema = new mongoose.Schema({
  shopifyId: {
    type: String,
  },
  title: {
    type: String
  },
  description: String,
  price: {
    type: Number
  },
  compareAtPrice: Number,
  images: [String],
  category: String,
  tags: [String],
  variants: [{
    id: String,
    title: String,
    price: Number,
    availableForSale: Boolean,
    selectedOptions: [{
      name: String,
      value: String
    }]
  }],
  availableForSale: {
    type: Boolean,
    default: true
  },
  vendor: String,
  productType: String,
  handle: String,
  lastSyncedAt: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
},{
    timestamps: true
});

const ProductCacheModel = mongoose.model('ProductCache', productCacheSchema);
export default ProductCacheModel;