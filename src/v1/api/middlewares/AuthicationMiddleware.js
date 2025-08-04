import User from "../models/Auth/auth.model.js"
import { success, badRequest, unauthorized, unknownError, created } from "../formatters/globalResponse.js"
import jwt from "jsonwebtoken"

export const protect = async(req , res , next)=>{
    try {

        let token;
        if(req.headers.authorization && req.headers.authorization.startsWith("Bearer")){
         token=req.headers.authorization.split(" ")[1]
        }

        if(!token){
         return unauthorized(res , "Not authorized to access this route.")
        }

        const decode = jwt.verify(token ,  process.env.JWT_SECRET)
        const user = await User.findById(decode.id).select("-password")
        if(!user){
            return badRequest(res , "No User found with token.")
        }

        if(!user.isActive){
            return badRequest(res , "User Account is Not Active.")
        }
        req.user=user;
        next()
  
    } catch (error) {
        next()
    }
}


// Define the Authorize Role //

export const authorize = (...roles)=>{
    return (req , res , next)=>{
        if(!roles.includes(req.user.role)){
            return badRequest(res ,  `User role ${req.user.role} is not authorized to access this route`,)
        }
        next()
    }
   
}


export const optionalAuth = async (req, res, next) => {
  try {
    let token

    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
      token = req.headers.authorization.split(" ")[1]

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        const user = await User.findById(decoded.id).select("-password")

        if (user && user.isActive) {
          req.user = user
        }
      } catch (error) {
        // Token is invalid, but we continue without user
      }
    }

    next()
  } catch (error) {
    next(error)
  }
}