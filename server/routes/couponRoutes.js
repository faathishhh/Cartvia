import express from "express";

import authenticate from "../middlewares/authMiddleware.js";
import { createCoupon, deleteCoupon, getCoupons, updateCoupon, validateCoupon } from "../controllers/couponControllers.js";



const router = express.Router();

// Admin routes
router.get("/coupons", authenticate, getCoupons);
router.post("/coupons", authenticate, createCoupon);
router.put("/coupons/:couponId", authenticate, updateCoupon);
router.delete("/coupons/:couponId", authenticate, deleteCoupon);

// Customer route
router.post("/coupons/validate", authenticate, validateCoupon);

export default router;