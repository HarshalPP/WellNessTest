import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();
import { Schema } from "mongoose";


// User Habit Schema

const userHabitSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  templateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'HabitTemplate',
    default: null
  },
  name: {
    type: String,
  },
  description: String,
  category: {
    type: String,
    enum: ['health', 'mindfulness', 'nutrition', 'self-care', 'productivity']
  },
  icon: String,
  color: {
    type: String,
    default: '#007AFF'
  },
  frequency: {
    type: String,
    enum: ['daily', 'weekly'],
    default: 'daily'
  },
  targetDays: [{
    type: Number,
    min: 0,
    max: 6
  }],
  reminders: [{
    time: {
      type: String,
      required: true
    },
    message: String,
    enabled: {
      type: Boolean,
      default: true
    }
  }],
  streak: {
    current: {
      type: Number,
      default: 0
    },
    longest: {
      type: Number,
      default: 0
    }
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  isActive: {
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
},{
    timestamps:true
});


const userHabit = mongoose.model('userHabilt' , userHabitSchema)
export default userHabit;