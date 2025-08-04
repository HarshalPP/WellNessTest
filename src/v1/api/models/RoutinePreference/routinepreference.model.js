import mongoose from "mongoose"

const sleepRecordSchema = new mongoose.Schema({
 date: { type: Date, default:Date.now() },
  actualBedtime: { type: Date },
  actualWakeTime: { type: Date },
  totalSleep: {
    hours: { type: Number },
    minutes: { type: Number },
  },
  sleepScore: { type: Number, default: 70 },
  quality: { type: Number, min: 1, max: 5, default: 3 },
})

sleepRecordSchema.pre("save", function (next) {
  if (this.actualBedtime && this.actualWakeTime) {
    if (this.actualWakeTime < this.actualBedtime) {
      return next(new Error("Wake-up time cannot be earlier than bedtime."));
    }

    const diffMs = this.actualWakeTime - this.actualBedtime;
    const totalSeconds = Math.floor(diffMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);

    this.totalSleep = { hours, minutes }; // FIXED
  }

  next();
});


const routinePreferenceSchema = new mongoose.Schema(
  {
    UserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

      date: { type: Date, default:Date.now() },
    sleepRecords: [sleepRecordSchema],

    notifications: {
      routineReminders: { type: Boolean, default: true },
      sleepReminders: { type: Boolean, default: true },
      goalReminders: { type: Boolean, default: true },
    },
    preferences: {
      timezone: { type: String, default: "UTC" },
      timeFormat: { type: String, enum: ["12h", "24h"], default: "24h" },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
)



// Method to get latest sleep record
routinePreferenceSchema.methods.getLatestSleep = function () {
  if (this.sleepRecords.length === 0) return null

  const latest = this.sleepRecords.sort((a, b) => new Date(b.date) - new Date(a.date))[0]
  return {
    ...latest.toObject(),
    formattedTotalSleep: `${latest.totalSleep.hours}h ${latest.totalSleep.minutes}m`,
  }
}

// Method to add sleep record
routinePreferenceSchema.methods.addSleepRecord = function (sleepData) {
  // Remove existing record for the same date
  this.sleepRecords = this.sleepRecords.filter(
    (record) => record.date.toDateString() !== new Date(sleepData.date).toDateString(),
  )

  // Add new record
  this.sleepRecords.push(sleepData)

  // Keep only last 30 records for performance
  if (this.sleepRecords.length > 30) {
    this.sleepRecords = this.sleepRecords.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 30)
  }

  return this.save()
}

// Method to get sleep insights for a period
routinePreferenceSchema.methods.getSleepInsights = function (period = "week") {
  const endDate = new Date()
  const startDate = new Date()

  switch (period) {
    case "today":
      startDate.setHours(0, 0, 0, 0)
      endDate.setHours(23, 59, 59, 999)
      break
    case "week":
      startDate.setDate(endDate.getDate() - 7)
      break
    case "month":
      startDate.setMonth(endDate.getMonth() - 1)
      break
    case "year":
      startDate.setFullYear(endDate.getFullYear() - 1)
      break
    case "all":
      startDate.setFullYear(2020)
      break
    default:
      startDate.setDate(endDate.getDate() - 7)
  }

  const periodRecords = this.sleepRecords.filter((record) => {
    const recordDate = new Date(record.date)
    return recordDate >= startDate && recordDate <= endDate
  })

  const totalNights = periodRecords.length
  const averageSleep =
    totalNights > 0
      ? periodRecords.reduce((sum, record) => sum + record.totalSleep.hours + record.totalSleep.minutes / 60, 0) /
        totalNights
      : 0

  const averageScore =
    totalNights > 0 ? periodRecords.reduce((sum, record) => sum + record.sleepScore, 0) / totalNights : 0

  const averageQuality =
    totalNights > 0 ? periodRecords.reduce((sum, record) => sum + record.quality, 0) / totalNights : 0

  return {
    period,
    totalNights,
    averageSleep: Math.round(averageSleep * 100) / 100,
    averageScore: Math.round(averageScore),
    averageQuality: Math.round(averageQuality * 10) / 10,
    records: periodRecords.sort((a, b) => new Date(b.date) - new Date(a.date)),
  }
}

// Virtual for formatted sleep duration
sleepRecordSchema.virtual("formattedDuration").get(function () {
  return `${this.totalSleep.hours}h ${this.totalSleep.minutes}m`
})

export default mongoose.model("RoutinePreference", routinePreferenceSchema)
