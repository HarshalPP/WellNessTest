import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();
import crypto from "crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";


// user schema //
const userSchema = new mongoose.Schema({

    email: {
        type: String
    },

    phone: {
        type: String,
        unique: true
    },

    password: {
        type: String,
        trim: true
    },

    isVerified: {
        type: Boolean,
        default: false
    },

    isActive: {
        type: Boolean,
        default: true
    },

    faceIdEnabled: { type: Boolean, default: false },
    passwordChangedAt: {
        type: Date,
        select: false, // Password change date won't be included in query results by default
    },
    // Token for resetting the password
    passwordResetToken: {
        type: String,
    },
    // Expiry date/time for the password reset token
    passwordResetExpires: {
        type: Date,
    },

    createdAt: {
        type: Date,
        default: Date.now
    },

    updatedAt: {
        type: Date,
        default: Date.now
    },

    lastLoginAt: {
        type: Date,
        default: Date.now
    },

    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    },

    // Profile information //
    profile: {
        firstName: {
            type: String,
        },
        lastName: {
            type: String,
        },
        avtar: {
            type: String,
        },
        dateOfBirth: Date,
        gender: {
            type: String,
            enum: ['male', 'female', 'other', 'prefer-not-to-say']
        },

        timezone: {
            type: String,
            default: 'UTC'
        },

        age: {
            type: Number
        },

        weight: {
            type: Number
        },

        moodLabel: {
            type: String,
            enum: ['very-sad', 'sad', 'neutral', 'happy', 'very-happy']
        },

        sought: {
            type: Boolean,
            default: false
        },

        Sleepquality: {
            type: String
        },

        wellnessGoals: [{
            type: String,
            enum: ['better-sleep', 'fitness', 'mindfulness', 'productivity', 'nutrition', 'self-care']
        }],

    },



    focusAreas: [{
        type: String,
        enum: ['yoga', 'journaling', 'water-intake', 'gratitude', 'meditation', 'exercise', 'reading']
    }],


    verification: {
        isPhoneVerified: {
            type: Boolean,
            default: false,
        },
        isEmailVerified: {
            type: Boolean,
            default: false,
        },
        phoneVerificationSid: String,
        phoneVerificationToken: String, // Twilio verification SID
        emailVerificationToken: String,
        verificationExpires: Date,
        otpAttempts: {
            type: Number,
            default: 0,
        },
        lastOtpSent: Date,
        otp: String, // Store OTP for verification
    },


// Routing Prefernence //
routinePreferences: {
  sleepSchedule: {
    sleepAt: {
      type: String, // e.g. '11:00 PM'
      default: null
    },
    wakeUpAt: {
      type: String, // e.g. '06:00 AM'
      default: null
    },
    repeatSnooze: {
      type: Number, // in minutes or count, based on logic
      default: 1
    },
    autoRepeatDays: {
      type: [String],
      enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      default: []
    },
    autoDisplaySleepStats: {
      type: Boolean,
      default: false
    },
    autoSetAlarm: {
      type: Boolean,
      default: false
    }
  },

  // You can keep your morning/evening preferences if needed
  morning: {
    enabled: { type: Boolean, default: true },
    time: { type: String, default: '06:00' }
  },


    night: {
    enabled: { type: Boolean, default: true },
    time: { type: String, default: '06:00' }
  },
  evening: {
    enabled: { type: Boolean, default: true },
    time: { type: String, default: '21:00' }
  },

  // Notification Preferences
  notifications: {
    habits: { type: Boolean, default: true },
    streaks: { type: Boolean, default: true },
    weekly: { type: Boolean, default: true }
  },

  // Streak Data
  streakData: {
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    totalDays: { type: Number, default: 0 }
  }
}


}, {
    timestamps: true
})


userSchema.pre('save', async function (next) {
    try {
        // Hash password if modified
        if (this.isModified('password')) {
            const salt = await bcrypt.genSalt(10);
            this.password = await bcrypt.hash(this.password, salt);
        }

        // Update lastLoginAt if needed
        if (!this.lastLoginAt) {
            this.lastLoginAt = Date.now();
        }

        next();
    } catch (err) {
        next(err);
    }
});



userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);

}


userSchema.methods.getResetPasswordToken = function () {
    const resetToken = crypto.randomBytes(20).toString("hex");

    // Set reset token and expiry time
    this.passwordResetToken = resetToken;
    this.passwordResetExpires = Date.now() + 15 * 60 * 1000; // 10 minutes

    return resetToken;
};


// method to generate jwt token //

userSchema.methods.getSignedToken = function () {
    return jwt.sign({ id: this._id, role: this.role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || '30d'
    });
}


userSchema.methods.toJSON = function () {
    const obj = this.toObject();
    delete obj.password;
    delete obj.passwordResetToken;
    delete obj.passwordResetExpires;
    return obj;
}



// user model //
const User = mongoose.model("User", userSchema);
export default User;

