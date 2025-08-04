import mongoose from "mongoose";
import { Schema } from "mongoose";

const journalEntrySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  date: {
    type: Date,
    required: true
  },
  title: {
    type: String,
    trim: true
  },
  content: {
    type: String,
    required: true
  },
  prompt: String,
  tags: [String],
  mood: {
    type: Number,
    min: 1,
    max: 5
  },
  isPrivate: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});


const journalModel = mongoose.model('journal' , journalEntrySchema)
export default journalModel;