import routinepreferenceModel from "../../models/RoutinePreference/routinepreference.model.js";
import User from "../../models/Auth/auth.model.js"
import { success, badRequest, unauthorized, unknownError, created } from "../../formatters/globalResponse.js"

// Make a Sleep Records //


export const SleepRecords = async (req, res) => {
  try {
    const UserId = req.user._id;
    const { wakeUp, bedtime } = req.query;

    let routine = await routinepreferenceModel.findOne({ UserId });
    if (!routine) {
      routine = new routinepreferenceModel({ UserId });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Find today's sleep record
    let existingRecord = routine.sleepRecords.find(record => {
      const recordDate = new Date(record.date);
      recordDate.setHours(0, 0, 0, 0);
      return recordDate.getTime() == today.getTime();
    });

    // Handle wakeUp
    if (wakeUp) {
      if (!existingRecord || !existingRecord.actualBedtime) {
        return badRequest(res, "No bedtime recorded for today. Please record bedtime first.");
      }

      if (existingRecord.actualWakeTime) {
        return badRequest(res, "Wake-up time already recorded for today.");
      }

      existingRecord.actualWakeTime = new Date();

      // Calculate total sleep time
      const diffMs = existingRecord.actualWakeTime - existingRecord.actualBedtime;
      const totalSeconds = Math.floor(diffMs / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);

      existingRecord.totalSleep = { hours, minutes };

      await routine.save();
      return success(res, "Wake-up time recorded successfully.", existingRecord);
    }

    // Handle bedtime
    if (bedtime) {
      if (existingRecord && existingRecord.actualBedtime) {
        return badRequest(res, "Bedtime already recorded for today.");
      }

      const newBedtime = new Date();
      if (existingRecord) {
        existingRecord.actualBedtime = newBedtime;
      } else {
        routine.sleepRecords.push({
          date: new Date(),
          actualBedtime: newBedtime,
          totalSleep: { hours: 0, minutes: 0 } // initialize to avoid schema issues
        });
      }

      await routine.save();
      return success(res, "Bedtime recorded successfully.", {
        message: "Sleep well! Don't forget to record your wake-up time tomorrow."
      });
    }

    return badRequest(res, "Please specify either 'wakeUp' or 'bedtime' in query parameters.");
  } catch (error) {
    console.error("Sleep Records Error:", error);
    return unknownError(res, error);
  }
};

// GET API to fetch today's sleep data
export const getTodaySleepData = async (req, res) => {
  try {
    const UserId = req.user._id;

    // Find user's routine
    const routine = await routinepreferenceModel.findOne({ UserId });
    if (!routine) {
      return notFound(res, "No sleep routine found for this user.");
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Find today's sleep record
    const todayRecord = routine.sleepRecords.find(record => {
      const recordDate = new Date(record.date);
      recordDate.setHours(0, 0, 0, 0);
      return recordDate.getTime() === today.getTime();
    });

    // Get sleep insights for better analysis
    const weeklyInsights = routine.getSleepInsights('week');
    const monthlyInsights = routine.getSleepInsights('month');

    // Calculate sleep stages (mock data - you can integrate with actual sleep tracking)
    const calculateSleepStages = (totalSleep) => {
      if (!totalSleep || (!totalSleep.hours && !totalSleep.minutes)) {
        return { rem: 0, core: 0, deep: 0 };
      }

      const totalMinutes = (totalSleep.hours * 60) + totalSleep.minutes;
      
      // Typical sleep stage percentages
      const remPercent = 0.25;      // 25% REM
      const deepPercent = 0.20;     // 20% Deep
      const corePercent = 0.55;     // 55% Core/Light

      return {
        rem: Math.round(totalMinutes * remPercent),
        core: Math.round(totalMinutes * corePercent),
        deep: Math.round(totalMinutes * deepPercent)
      };
    };

    const formatTime = (minutes) => {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
    };

    // Prepare response data
    const responseData = {
      date: today.toDateString(),
      hasRecord: !!todayRecord,
      sleepData: null,
      status: {
        wakeUpStatus: routine.wakeUpStatus || false,
        bedtimeStatus: routine.bedtimeStatus || false,
        canRecordBedtime: !todayRecord?.actualBedtime,
        canRecordWakeUp: todayRecord?.actualBedtime && !todayRecord?.actualWakeTime
      },
      userSettings: {
        wakeUpTime: routine.wakeUpTime || "07:00",
        bedTime: routine.bedTime || "22:00",
        timezone: routine.preferences?.timezone || "UTC"
      },
      insights: {
        weeklyAverage: weeklyInsights.averageSleep,
        monthlyAverage: monthlyInsights.averageSleep,
        weeklyScore: weeklyInsights.averageScore,
        totalNightsThisWeek: weeklyInsights.totalNights
      }
    };

    if (todayRecord) {
      const sleepStages = calculateSleepStages(todayRecord.totalSleep);
      
      responseData.sleepData = {
        actualBedtime: todayRecord.actualBedtime,
        actualWakeTime: todayRecord.actualWakeTime,
        totalSleep: {
          hours: todayRecord.totalSleep?.hours || 0,
          minutes: todayRecord.totalSleep?.minutes || 0,
          formatted: todayRecord.totalSleep ? 
            `${todayRecord.totalSleep.hours || 0}.${String(Math.round((todayRecord.totalSleep.minutes || 0) / 60 * 100)).padStart(2, '0')}h` : 
            "0h"
        },
        sleepScore: todayRecord.sleepScore || 70,
        quality: todayRecord.quality || 3,
        sleepStages: {
          rem: {
            minutes: sleepStages.rem,
            formatted: formatTime(sleepStages.rem)
          },
          core: {
            minutes: sleepStages.core,
            formatted: formatTime(sleepStages.core)
          },
          deep: {
            minutes: sleepStages.deep,
            formatted: formatTime(sleepStages.deep)
          }
        },
        isComplete: !!(todayRecord.actualBedtime && todayRecord.actualWakeTime)
      };
    }

    return success(res, "Today's sleep data retrieved successfully.", responseData);

  } catch (error) {
    console.error("Get Sleep Data Error:", error);
    return unknownError(res, error);
  }
};

// GET API to fetch sleep data for a specific date
export const getSleepDataByDate = async (req, res) => {
  try {
    const UserId = req.user._id;
    const { date } = req.params; // Expected format: YYYY-MM-DD

    if (!date) {
      return badRequest(res, "Date parameter is required.");
    }

    // Parse and validate date
    const targetDate = new Date(date);
    if (isNaN(targetDate.getTime())) {
      return badRequest(res, "Invalid date format. Use YYYY-MM-DD.");
    }

    targetDate.setHours(0, 0, 0, 0);

    // Find user's routine
    const routine = await routinepreferenceModel.findOne({ UserId });
    if (!routine) {
      return notFound(res, "No sleep routine found for this user.");
    }

    // Find sleep record for the specified date
    const dateRecord = routine.sleepRecords.find(record => {
      const recordDate = new Date(record.date);
      recordDate.setHours(0, 0, 0, 0);
      return recordDate.getTime() === targetDate.getTime();
    });

    if (!dateRecord) {
      return success(res, "No sleep record found for this date.", {
        date: targetDate.toDateString(),
        hasRecord: false,
        sleepData: null
      });
    }

    const responseData = {
      date: targetDate.toDateString(),
      hasRecord: true,
      sleepData: {
        actualBedtime: dateRecord.actualBedtime,
        actualWakeTime: dateRecord.actualWakeTime,
        totalSleep: {
          hours: dateRecord.totalSleep?.hours || 0,
          minutes: dateRecord.totalSleep?.minutes || 0,
          formatted: dateRecord.totalSleep ? 
            `${dateRecord.totalSleep.hours || 0}.${String(Math.round((dateRecord.totalSleep.minutes || 0) / 60 * 100)).padStart(2, '0')}h` : 
            "0h"
        },
        sleepScore: dateRecord.sleepScore || 70,
        quality: dateRecord.quality || 3,
        isComplete: !!(dateRecord.actualBedtime && dateRecord.actualWakeTime)
      }
    };

    return success(res, "Sleep data retrieved successfully.", responseData);

  } catch (error) {
    console.error("Get Sleep Data By Date Error:", error);
    return unknownError(res, error);
  }
};

// GET API to fetch sleep history/trends
export const getSleepHistory = async (req, res) => {
  try {
    const UserId = req.user._id;
    const { period = 'week', limit = 30 } = req.query;

    // Find user's routine
    const routine = await routinepreferenceModel.findOne({ UserId });
    if (!routine) {
      return notFound(res, "No sleep routine found for this user.");
    }

    // Get insights for the specified period
    const insights = routine.getSleepInsights(period);

    // Format records for better readability
    const formattedRecords = insights.records.map(record => ({
      date: record.date,
      actualBedtime: record.actualBedtime,
      actualWakeTime: record.actualWakeTime,
      totalSleep: {
        hours: record.totalSleep?.hours || 0,
        minutes: record.totalSleep?.minutes || 0,
        formatted: record.totalSleep ? 
          `${record.totalSleep.hours || 0}h ${record.totalSleep.minutes || 0}m` : 
          "0h 0m"
      },
      sleepScore: record.sleepScore || 70,
      quality: record.quality || 3,
      isComplete: !!(record.actualBedtime && record.actualWakeTime)
    })).slice(0, parseInt(limit));

    const responseData = {
      period,
      summary: {
        totalNights: insights.totalNights,
        averageSleep: insights.averageSleep,
        averageScore: insights.averageScore,
        averageQuality: insights.averageQuality
      },
      records: formattedRecords,
      trends: {
        sleepConsistency: calculateSleepConsistency(formattedRecords),
        qualityTrend: calculateQualityTrend(formattedRecords)
      }
    };

    return success(res, "Sleep history retrieved successfully.", responseData);

  } catch (error) {
    console.error("Get Sleep History Error:", error);
    return unknownError(res, error);
  }
};

// Helper function to calculate sleep consistency
const calculateSleepConsistency = (records) => {
  if (records.length < 2) return "Insufficient data";
  
  const bedtimes = records
    .filter(r => r.actualBedtime)
    .map(r => new Date(r.actualBedtime).getHours() * 60 + new Date(r.actualBedtime).getMinutes());
  
  if (bedtimes.length < 2) return "Insufficient data";
  
  const variance = bedtimes.reduce((sum, time, _, arr) => {
    const mean = arr.reduce((a, b) => a + b) / arr.length;
    return sum + Math.pow(time - mean, 2);
  }, 0) / bedtimes.length;
  
  const standardDeviation = Math.sqrt(variance);
  
  if (standardDeviation < 30) return "Very consistent";
  if (standardDeviation < 60) return "Consistent";
  if (standardDeviation < 120) return "Moderately consistent";
  return "Inconsistent";
};

// Helper function to calculate quality trend
const calculateQualityTrend = (records) => {
  if (records.length < 3) return "Insufficient data";
  
  const recentQuality = records.slice(0, 3).reduce((sum, r) => sum + r.quality, 0) / 3;
  const olderQuality = records.slice(-3).reduce((sum, r) => sum + r.quality, 0) / 3;
  
  const difference = recentQuality - olderQuality;
  
  if (difference > 0.5) return "Improving";
  if (difference < -0.5) return "Declining";
  return "Stable";
};