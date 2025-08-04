import mongoose from "mongoose";
import dotenv from 'dotenv'
import { Schema } from "mongoose";
dotenv.config();

// Mood Entry Schema
const moodEntrySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  mood: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  moodLabel: {
    type: String,
    enum: ['very-sad', 'sad', 'neutral', 'happy', 'very-happy']
  },
  energy: {
    type: Number,
    min: 1,
    max: 5
  },
  stress: {
    type: Number,
    min: 1,
    max: 5
  },
  tags: [{
    type: String,
    enum: ['grateful', 'anxious', 'calm', 'excited', 'tired', 'motivated', 'overwhelmed', 'peaceful', 'frustrated', 'content']
  }],
  notes: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const MoodEntery = mongoose.model('mood' , moodEntrySchema)
export default MoodEntery;