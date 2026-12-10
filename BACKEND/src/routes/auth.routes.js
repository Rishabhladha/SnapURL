import express from "express"
import { register_user, login_user, logout_user, get_current_user, get_session } from "../controller/auth.controller.js"
import { sendForgotPasswordOtp, verifyOtpAndResetPassword } from "../controller/otp.controller.js"
import { authMiddleware } from "../middleware/auth.middleware.js"
import { authLimiter } from "../middleware/rateLimiter.js"

const router = express.Router()

router.post("/register", authLimiter, register_user)
router.post("/login", authLimiter, login_user)
router.post("/logout", logout_user)
router.get("/logout", logout_user)
router.get("/me", authMiddleware, get_current_user)
router.get("/session", get_session)

// Forgot password OTP flow
router.post("/forgot-password", authLimiter, sendForgotPasswordOtp)
router.post("/reset-password", authLimiter, verifyOtpAndResetPassword)

export default router