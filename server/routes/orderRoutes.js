import express from "express";

import authenticate from "../middlewares/authMiddleware.js";
import adminOnly from "../middlewares/adminMiddleware.js";
import { createOrder, createRazorpayOrder, getAllOrders, getMyOrders, getOrderById, razorpayWebhook, recordRazorpayPaymentFailure, updateOrderStatus, verifyRazorpayPayment } from "../controllers/orderControllers.js";



const router = express.Router();

// Customer Orders
router.post("/orders", authenticate, createOrder);
router.get("/my-orders", authenticate, getMyOrders);

// Razorpay Payments
router.post("/razorpay/create-order", authenticate, createRazorpayOrder);
router.post("/razorpay/verify-payment", authenticate, verifyRazorpayPayment);
router.post("/razorpay/payment-failed", authenticate, recordRazorpayPaymentFailure);

// Admin Orders
router.get("/admin/orders", authenticate, adminOnly, getAllOrders);
router.get("/admin/orders/:id", authenticate, adminOnly, getOrderById);
router.patch("/admin/orders/:id/status", authenticate, adminOnly, updateOrderStatus);

// Razorpay Webhook
router.post("/razorpay/webhook", razorpayWebhook);

export default router;