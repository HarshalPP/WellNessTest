/**
 * Rate limiting middleware
 * Implements different rate limiting strategies
 */

import rateLimit , {ipKeyGenerator } from 'express-rate-limit'
import config from "../config/index.js"
import { logger } from "../utils/logger.js"
import { success, badRequest, unauthorized, unknownError, created } from "../formatters/globalResponse.js"


// custome Rate Limit Handleer //

const rateLimitHandler = (req, res) => {
    logger.warn(
        'Rate Limit Exceeded',
        {
            ip: req.ip,
            url: req.url,
            userAgent: req.get('User-Agent'),
        }
    )

      res.status(429).json(
    createResponse(
      false, 
      'Too many requests, please try again later', 
      null, 
      'RATE_LIMIT_EXCEEDED'
    )

);
}

// Generarte Rate Limiter //
export const rateLimiter = rateLimit({
   windowMs: config.rateLimit.windowMs,
   max:config.rateLimit.maxRequests,
   standardHeaders:true,
   legacyHeaders:false,
})


/**
 * Strict rate limiter for authentication endpoints
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  handler: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
});


/**
 * API rate limiter for authenticated users
 */
export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 requests per minute
  handler: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
});
