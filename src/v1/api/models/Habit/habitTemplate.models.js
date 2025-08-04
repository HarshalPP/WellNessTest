import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();
import { Schema  } from "mongoose";

// Habit Template Schema
const habitTemplateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['health', 'mindfulness', 'nutrition', 'self-care', 'productivity']
  },
  icon: String,
  color: {
    type: String,
    default: '#007AFF'
  },
  defaultFrequency: {
    type: String,
    enum: ['daily', 'weekly'],
    default: 'daily'
  },
  defaultReminders: [{
    time: String,
    message: String
  }],
  suggestedGoals: [{
    type: String,
    enum: ['better-sleep', 'fitness', 'mindfulness', 'productivity', 'nutrition', 'self-care']
  }],
  tips: [String],
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
},
{
  timestamps: true
});


// Create Habit Template Model

const HabitTemplate = mongoose.model('HabitTemplate', habitTemplateSchema);
export default HabitTemplate;