import express from "express";
import {registerWithNewNumber , verifyRegistrationOTP ,  
    resendRegistrationOTP , loginWithPhone , 
    forgotPassword , resetPassword , changePassword , profileUpdate , viewProfile , enablefaceId} from "../../controllers/AuthController/auth.controller.js"



import {protect , authorize , optionalAuth} from "../../middlewares/AuthicationMiddleware.js"
const router = express.Router();


// User Authications //
router.post("/registerWithNewNumber" , registerWithNewNumber)
router.post("/login" , loginWithPhone)
router.post("/verifyRegistrationOTP" , verifyRegistrationOTP)
router.post("/resendRegistrationOTP" , resendRegistrationOTP)
router.post("/forgotPassword" , forgotPassword)
router.post("/resetPassword/:code" , resetPassword)
router.post("/changePassword" , protect , changePassword)
router.post("/profileUpdate" , protect , profileUpdate)
router.get("/viewProfile" , protect ,  viewProfile)
router.post("/enablefaceId" , protect , enablefaceId)



export default router;