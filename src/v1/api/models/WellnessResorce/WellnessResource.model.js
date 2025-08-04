import mongoose from "mongoose";
const  { Schema } = mongoose;


const wellnessResourceSchema = new mongoose.Schema({
  title: {
    type: String,
  },
  content: {
    type: String,

  },
  excerpt: String,
  author: {
    type: String,
  },
  category: {
    type: String,
    enum: ['mindfulness', 'nutrition', 'fitness', 'sleep', 'productivity', 'self-care', 'mental-health']
  },
  tags: [String],
  readTime: {
    type: Number,
  },
  image: String,
  isPublished: {
    type: Boolean,
    default: false
  },
  publishedAt: Date,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
},{
    timestamps:true
});


const WellnessResourceModel = mongoose.model('WellnessResource' , wellnessResourceSchema)
export default WellnessResourceModel;