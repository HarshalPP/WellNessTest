import mongoose from "mongoose";
const { Schema } = mongoose;

// Product Cache Schema

const userAnalyticsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  metrics: {
    habitsCompleted: {
      type: Number,
      default: 0
    },
    habitsTotal: {
      type: Number,
      default: 0
    },
    moodAverage: Number,
    energyAverage: Number,
    stressAverage: Number,
    journalEntries: {
      type: Number,
      default: 0
    },
    screenTime: Number,
    streakMaintained: {
      type: Boolean,
      default: false
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
},{
    timestamps: true
});

const UserAnalyticsModel = mongoose.model('UserAnalytics', userAnalyticsSchema);
export default UserAnalyticsModel;
