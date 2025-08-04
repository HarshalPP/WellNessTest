import twilio from "twilio"
const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
import dotenv from "dotenv"
dotenv.config();
import { saveOtpToDatabase, getOtpFromDatabase } from "../controllers/AuthController/auth.controller.js"


// Generate a 6-digit OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

export const sendOTP = async (phoneNumber) => {
  try {
    const otp = generateOTP();

    const message = await client.messages.create({
      body: `Your verification code is ${otp}`,
      from: process.env.TWILIO_PHONE_NUMBER, // e.g., "+1234567890"
      to: phoneNumber,
    });

    console.log("OTP sent successfully:", message.sid);

    // Save OTP in DB for later verification (implement this logic yourself)
    await saveOtpToDatabase(phoneNumber, otp);

    return {
      success: true,
      sid: message.sid,
      otp: otp, // For testing/logging only. Don’t return this in production
    };


  } catch (error) {
    console.error("Failed to send OTP:", error);
    throw new Error(`Failed to send OTP: ${error.message}`);
  }
};

export const verifyOTP = async (phoneNumber, code) => {
  try {
    const storedOtp = await getOtpFromDatabase(phoneNumber , code);
    console.log("Stored OTP:", storedOtp);

    const isValid = storedOtp && storedOtp?.verification?.otp == code && storedOtp?.verification?.verificationExpires > Date.now();
    return {
      success: isValid,
      message: isValid ? "OTP verified successfully" : "Invalid or expired OTP",
    };
  } catch (error) {
    console.error("Failed to verify OTP:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

export const sendResetLinkSMS = async (phoneNumber, resetUrl) => {
  try {
    const messageBody = `Reset your password using this link: ${resetUrl} (valid for 10 minutes)`;

    const message = await client.messages.create({
      body: messageBody,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phoneNumber,
    });

    console.log("Password reset link sent via SMS:", message.sid);

    return {
      success: true,
      sid: message.sid,
    };
  } catch (error) {
    console.error("Failed to send reset SMS:", error);
    throw new Error(`Failed to send reset link: ${error.message}`);
  }
};

// Send custom SMS (for other notifications)
export const sendSMS = async (to, message) => {
  try {
    const result = await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: to,
    })

    console.log("SMS sent:", result.sid)
    return result
  } catch (error) {
    console.error("SMS sending failed:", error)
    throw error
  }
}

// Format phone number to E.164 format
export const formatPhoneNumber = (phoneNumber, countryCode = "+91") => {
  // Remove all non-digit characters
  const cleaned = phoneNumber.replace(/\D/g, "")

  // If it doesn't start with country code, add it
  if (!cleaned.startsWith(countryCode.replace("+", ""))) {
    return `${countryCode}${cleaned}`
  }

  return `+${cleaned}`
}

// Validate phone number format
export const isValidPhoneNumber = (phoneNumber) => {
  // Basic E.164 format validation
  const phoneRegex = /^\+[1-9]\d{1,14}$/
  return phoneRegex.test(phoneNumber)
}

