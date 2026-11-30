import express from "express";
import authenticate from "../middlewares/authMiddleware.js";
import { createOrder, createRazorpayOrder, getAllOrders, getMyOrders, getOrderById, updateOrderStatus, verifyRazorpayPayment } from "../controllers/orderControllers.js";
import adminOnly from "../middlewares/adminMiddleware.js";



const router = express.Router();

router.post("/orders", authenticate, createOrder);
router.post("/razorpay/create-order", authenticate, createRazorpayOrder);
router.post("/razorpay/verify-payment", authenticate, verifyRazorpayPayment);
router.get("/my-orders", authenticate, getMyOrders);
router.get("/admin/orders", authenticate, adminOnly, getAllOrders);
router.get("/admin/orders/:id", authenticate, adminOnly, getOrderById);
router.patch("/admin/orders/:id/status", authenticate, adminOnly, updateOrderStatus);


export default router;