import User from "../../models/Auth/auth.model.js"
import { success, badRequest, unauthorized, unknownError, created } from "../../formatters/globalResponse.js"
import { sendOTP, verifyOTP, formatPhoneNumber, isValidPhoneNumber, sendSMS , sendResetLinkSMS } from "../../utils/sms.js"
import bcrypt from "bcrypt";
import crypto from "crypto";
// Register with New Number //

export const registerWithNewNumber = async (req, res) => {
  try {
    const { phone, password, countryCode = "+91" } = req.body;

    if (!phone || !password) {
      return badRequest(res, "Phone number and password are required.");
    }

    const formattedPhone = formatPhoneNumber(phone, countryCode);
    if (!isValidPhoneNumber(formattedPhone)) {
      return badRequest(
        res,
        "Invalid phone number format. Please use E.164 format (e.g., +1234567890)."
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let existingUser = await User.findOne({ phone: formattedPhone });

    // OTP throttle logic
    if (existingUser) {
      console.log("Existing user found:", existingUser._id);

      const now = Date.now();
      const lastSent = new Date(existingUser.verification?.lastOtpSent).getTime();

      if (lastSent && now - lastSent < 60000) {
        return badRequest(res, {
          success: false,
          message: "Please wait before requesting another OTP",
          retryAfter: Math.ceil((60000 - (now - lastSent)) / 1000),
        });
      }

      if (existingUser.verification?.otpAttempts >= 5) {
        const hoursSinceLastAttempt = (now - lastSent) / (1000 * 60 * 60);
        if (hoursSinceLastAttempt < 1) {
          return badRequest(res, {
            success: false,
            message:
              "Maximum OTP attempts reached. Please try again after 1 hour.",
            retryAfter: Math.ceil(60 - hoursSinceLastAttempt * 60),
          });
        }
      }
    }

    const otpResult = await sendOTP(formattedPhone);


    if (!otpResult.success) {
      return unknownError(res, "Failed to send OTP. Try again later.");
    }

    const verificationData = {
      phoneVerificationSid: otpResult.sid,
      lastOtpSent: new Date(),
      otpAttempts: existingUser ? (existingUser.verification?.otpAttempts || 0) + 1 : 1,
      verificationExpires: new Date(Date.now() + 10 * 60 * 1000),
      isPhoneVerified: false,
      otp: otpResult.otp, // Store OTP for verification
    };

    const user = await User.findOneAndUpdate(
      { phone: formattedPhone },
      {
        $set: {
          phone: formattedPhone,
          password: hashedPassword,
          verification: verificationData,
          isActive: false,
        },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      { new: true, upsert: true }
    );

    return success(
      res,
      "User registered successfully. Please verify your phone number.",
      {
        userId: user._id,
        phone: user.phone,
        verificationSid: otpResult.sid,
        retryAfter: 60,
      }
    );
  } catch (error) {
    console.error("Error in registerWithNewNumber:", error);
    return unknownError(res, "An error occurred while registering. Please try again later.");
  }
};


// verify OTP for registration //
export const verifyRegistrationOTP = async (req, res) => {
    try {
        const { phone, code } = req.body;
        if (!phone || !code) {
            return badRequest(res, "Phone number and OTP code are required.");
        }
        const country = req.body.countryCode || "+91";
        const formattedPhone = formatPhoneNumber(phone , country);

        // find user by phone number //

        const user = await User.findOne({ phone: formattedPhone });
        if (!user) {
            return badRequest(res, "User not found with this phone number.");
        }

        if (user.verification.isPhoneVerified) {
            return badRequest(res, "Phone number is already verified.");
        }

        // Check if OTP has expired
        if (user.verification.verificationExpires < Date.now()) {
            return badRequest(res, "OTP has expired. Please request a new OTP.");
        }

        const verificationResult = await verifyOTP(formattedPhone, code);
        if (verificationResult.success) {
            // Update user verification status
            user.verification.isPhoneVerified = true
            user.verification.phoneVerificationSid = undefined
            user.verification.verificationExpires = undefined
            user.verification.otpAttempts = 0
            user.isActive = true
            await user.save();

            return success(res, "Phone number verified successfully.", {
                userId: user._id,
                phone: user.phone,
                isActive: user.isActive
            });
        }
        return badRequest(res, verificationResult.message || "Invalid OTP code.");

    } catch (error) {
        return unknownError(res, "An error occurred while verifying the OTP. Please try again later.");

    }
}


// Resend OTP for registration //
export const resendRegistrationOTP = async (req, res) => {
  try {
    const { phone, countryCode = "+91" } = req.body;

    if (!phone) {
      return badRequest(res, "Phone number is required.");
    }

    const formattedPhone = formatPhoneNumber(phone, countryCode);
    if (!isValidPhoneNumber(formattedPhone)) {
      return badRequest(res, "Invalid phone number format.");
    }

    // Find user by formatted phone number
    const user = await User.findOne({ phone: formattedPhone });

    if (!user) {
      return badRequest(res, "User not found with this phone number.");
    }

    if (user.verification?.isPhoneVerified) {
      return badRequest(res, "Phone number is already verified.");
    }

    // Rate limiting: check time since last OTP sent
    const now = Date.now();
    const lastSent = new Date(user.verification?.lastOtpSent || 0).getTime();

    if (now - lastSent < 60000) {
      return badRequest(res, {
        success: false,
        message: "Please wait before requesting another OTP",
        retryAfter: Math.ceil((60000 - (now - lastSent)) / 1000),
      });
    }

    // Block if too many attempts in the past hour
    if (user.verification?.otpAttempts >= 5) {
      const hoursSinceLastAttempt = (now - lastSent) / (1000 * 60 * 60);
      if (hoursSinceLastAttempt < 1) {
        return badRequest(res, {
          success: false,
          message: "Maximum OTP attempts reached. Please try again after 1 hour.",
          retryAfter: Math.ceil(60 - hoursSinceLastAttempt * 60),
        });
      } else {
        // Reset OTP attempts after 1 hour
        user.verification.otpAttempts = 0;
      }
    }

    // Send OTP
    const otpResult = await sendOTP(formattedPhone);
    if (!otpResult.success) {
      return unknownError(res, "Failed to send OTP. Try again later.");
    }

    // Update OTP-related fields
    user.verification.phoneVerificationSid = otpResult.sid;
    user.verification.lastOtpSent = new Date();
    user.verification.otp = otpResult.otp; // Store OTP in DB (optional, if needed)
    user.verification.otpAttempts += 1;
    user.verification.verificationExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    await user.save();

    return success(res, "OTP resent successfully.", {
      userId: user._id,
      phone: user.phone,
      verificationSid: otpResult.sid,
      retryAfter: 60,
    });
  } catch (error) {
    console.error("Error in resendRegistrationOTP:", error);
    return unknownError(res, "An error occurred while resending OTP.");
  }
};


// login with phone number //
export const loginWithPhone = async (req, res) => {
    try {
        const { phone, password } = req.body;

        if (!phone || !password) {
            return badRequest(res, "Phone number and password are required.");
        }

        // Find user by phone number
        const user = await User.findOne({ phone:phone });
        if (!user) {
            return badRequest(res, "User not found with this phone number.");
        }

        // Check if user is active
        if (!user.verification.isPhoneVerified) {
            return badRequest(res, "User account is not active. Please verify your phone number.");
        }

        // Check password
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return badRequest(res, "Invalid password.");
        }

        user.lastLoginAt = Date.now();
        await user.save();

        // Generate JWT token
        const token = user.getSignedToken();

        return success(res, "Login successful.", {
            userId: user._id,
            phone: user.phone,
            token: token
        });

    } catch (error) {
        console.error("Error in loginWithPhone:", error);
        return unknownError(res, "An error occurred while logging in. Please try again later.");
    }
}



export const saveOtpToDatabase = async (phone, otp) => {
  const verificationExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

  const user = await User.findOneAndUpdate(
    { phone },
    {
      $set: {
        'verification.phoneVerificationSid': otp.sid || null, // optional if using messaging
        'verification.lastOtpSent': new Date(),
        'verification.verificationExpires': verificationExpires,
        'verification.isPhoneVerified': false,
      },
      $inc: {
        'verification.otpAttempts': 1
      }
    },
    {
      new: true,
      upsert: true // in case the user doesn't exist, create a new one
    }
  );

  return user;
};


export const getOtpFromDatabase = async (phone , code) => {
    console.log("Fetching OTP for phone:", phone, "and code:", code);
  return await User.findOne({
    phone: phone,
    'verification.otp': code,
  }, {
    'verification.otp': 1,
    'verification.verificationExpires': 1
  });
};



// forgot password //
export const forgotPassword = async (req, res) => {
  try {
    const { phone, countryCode = "+91" } = req.body;

    if (!phone) {
     return success(res , "Number does not exist")
    }

    const formattedPhone = `${countryCode}${phone}`;
    const user = await User.findOne({ phone: formattedPhone });

    if (!user) {
     return badRequest(res , "User not found")
    }

    // Generate reset token
    const resetToken = Math.floor(1000 + Math.random()*9000);

    user.verification.phoneVerificationToken = resetToken;
    user.verification.verificationExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

    await user.save();


    // Send reset URL via SMS
    const resetUrl = resetToken;
   const smsBody = `This is your password reset code: ${resetUrl}. Please use it within 10 minutes.`;


    try {
      await sendResetLinkSMS(formattedPhone, smsBody);

      return success(res , {
         success: true,
        message: "Password reset link sent via SMS",
      })
    } catch (err) {
      // Cleanup if SMS failed
      user.verification.phoneVerificationToken = undefined;
      user.verification.verificationExpires = undefined;
      await user.save();
      return unknownError(res , "Internal server Error")
    }
  } catch (error) {
   return unknownError(res , error)
  }
};


// Reset Password
export const resetPassword = async (req, res) => {
  try {
    const { code } = req.params;
    const { password } = req.body;

    if (!code || !password) {
      return badRequest(res , "token or password is not Provided")
    }

    const user = await User.findOne({
      "verification.phoneVerificationToken": code,
      "verification.verificationExpires": { $gt: Date.now() },
    });

    if (!user) {
      return badRequest(res , "User not found")
    }

    // Set new password
    user.password = password;
    user.verification.phoneVerificationToken = undefined;
    user.verification.verificationExpires = undefined;

    await user.save();


    return success(res , {
      success:true,
      message:"Password reset successfully"
    })

  } catch (error) {
    return unknownError(res , "Internal Server Error")
  }
};


// change the password //

export const changePassword =  async(req , res)=>{
  try {
    const UserId= req.user._id
    const {currentPassword , newPassword} = req.body;

    if(!currentPassword){
      return badRequest(res , "Please Provide the Current Password")
    }

    if(!newPassword){
      return badRequest(res , "Please Provide the New Password")
    }

    const findUser= await User.findById(UserId).select("+password")
    if(!findUser){
      return badRequest(res , "User not found.")
    }

    const isMatch = await findUser.comparePassword(currentPassword)
    if(!isMatch){
      return badRequest(res , "Current Password is incorrect")
    }

    findUser.password=newPassword;
    await findUser.save();

    return success(res , "Password Changed Successfully.")
    
  } catch (error) {
    return unknownError(res , error)
  }
}


// Profile Update 

export const profileUpdate = async(req , res)=>{
  try {

     const UserId = req.user._id;
     const findUser = await User.findById(UserId).lean();
     if(!findUser){
      return badRequest(res , "User not found")
     }

     const UpdateProfile = await User.findByIdAndUpdate(UserId  , 
      {
       $set:req.body
     }
     ,{
      new:true
     })

     return success(res , "Profile Update Successfully" , UpdateProfile)
  } catch (error) {
    return unknownError(res , error)
  }
}


// View Profile //

export const viewProfile = async(req , res)=>{
  try {

    const UserId = req.user._id;
    const findUser = await User.findById(UserId)
    if(!findUser){
      return success(res , "User not found")
    }
    return success(res , "Profile fetched successfully" ,  findUser)
    
  } catch (error) {
    return unknownError(res , error)
  }
}


// Face Id Enable //

export const enablefaceId = async(req , res)=>{
  try {

    const UserId = req.user._id;
    const findUser = await User.findById(UserId)
    if(!findUser){
      return badRequest(res , "User not found")
    }

    const UpdateUser = await User.findByIdAndUpdate(UserId , {
      faceIdEnabled:true
    })
    return success(res , "Face ID enabled successfully." , UpdateUser)
    
  } catch (error) {
    return unknownError(res , error)
  }
}




