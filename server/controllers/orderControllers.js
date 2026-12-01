import Order from "../models/orderModel.js";
import Cart from "../models/cartModel.js";
import User from "../models/userModel.js";
import Coupon from "../models/couponModel.js";
import razorpay from "../config/razorpay.js";
import crypto from "crypto";


// ==========================================
// ORDER STATUS HISTORY HELPER
// ==========================================

const addStatusHistory = (order, status, note = "") => {

    const lastHistory =
        order.statusHistory?.[order.statusHistory.length - 1];

    // Avoid duplicate consecutive status entries
    if (lastHistory?.status === status) {
        return;
    }

    order.statusHistory.push({
        status,
        note,
        updatedAt: new Date(),
    });
};


// Default notes for order statuses
const getStatusNote = (status) => {

    const notes = {
        Pending: "Your order has been placed successfully.",
        Confirmed: "Your order has been confirmed.",
        Processing: "Your order is being prepared.",
        Shipped: "Your order is on the way.",
        Delivered: "Your order has been delivered successfully.",
        Cancelled: "Your order has been cancelled.",
    };

    return notes[status] || "Order status updated.";
};


// ==========================================
// CALCULATE COUPON DISCOUNT
// ==========================================

const calculateCouponDiscount = async (couponCode, subtotal) => {

    if (!couponCode) {
        return {
            coupon: null,
            couponCode: null,
            discountAmount: 0,
        };
    }

    const code = couponCode.trim().toUpperCase();

    const coupon = await Coupon.findOne({
        code,
        isActive: true,
    });

    if (!coupon) {
        const error = new Error("Invalid or inactive coupon");
        error.statusCode = 400;
        throw error;
    }

    if (new Date(coupon.expiryDate) < new Date()) {
        const error = new Error("This coupon has expired");
        error.statusCode = 400;
        throw error;
    }

    if (
        coupon.usageLimit !== null &&
        coupon.usedCount >= coupon.usageLimit
    ) {
        const error = new Error("Coupon usage limit reached");
        error.statusCode = 400;
        throw error;
    }

    if (subtotal < coupon.minOrderAmount) {
        const error = new Error(
            `Minimum order amount is ₹${coupon.minOrderAmount}`
        );

        error.statusCode = 400;
        throw error;
    }

    let discountAmount = 0;

    if (coupon.discountType === "percentage") {

        discountAmount =
            (subtotal * coupon.discountValue) / 100;

        if (coupon.maxDiscount !== null) {
            discountAmount = Math.min(
                discountAmount,
                coupon.maxDiscount
            );
        }

    } else {

        discountAmount = coupon.discountValue;
    }

    discountAmount = Math.min(
        Math.round(discountAmount * 100) / 100,
        subtotal
    );

    return {
        coupon: coupon._id,
        couponCode: coupon.code,
        discountAmount,
    };
};


// ==========================================
// COUNT COUPON USAGE ONLY ONCE
// ==========================================

const countCouponUsageOnce = async (orderId) => {

    const order = await Order.findOneAndUpdate(
        {
            _id: orderId,
            coupon: { $ne: null },
            couponUsageCounted: false,
        },
        {
            $set: {
                couponUsageCounted: true,
            },
        },
        {
            new: true,
        }
    );

    if (order?.coupon) {

        await Coupon.findByIdAndUpdate(
            order.coupon,
            {
                $inc: {
                    usedCount: 1,
                },
            }
        );
    }
};


// ==========================================
// PLACE COD ORDER
// ==========================================

export const createOrder = async (req, res) => {

    try {

        const userId = req.user._id;

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        const address =
            req.body.shippingAddress || user.address;

        user.address = address;
        await user.save();

        if (
            !address?.fullName ||
            !address?.phone ||
            !address?.street ||
            !address?.city ||
            !address?.state ||
            !address?.pincode
        ) {
            return res.status(400).json({
                success: false,
                message: "Please complete your delivery address",
            });
        }

        const cart = await Cart.findOne({
            user: userId,
        }).populate("items.product");

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your cart is empty",
            });
        }

        const orderItems = cart.items.map((item) => {

            if (!item.product) {
                throw new Error(
                    "A product in your cart is no longer available"
                );
            }

            return {
                product: item.product._id,
                productName: item.product.productName,
                image: item.product.images?.[0] || "",
                price: item.price,
                quantity: item.quantity,
            };
        });

        const subtotal = orderItems.reduce(
            (total, item) =>
                total + item.price * item.quantity,
            0
        );

        const couponDetails = await calculateCouponDiscount(
            req.body.couponCode,
            subtotal
        );

        const deliveryCharge = subtotal >= 999 ? 0 : 50;

        const totalAmount =
            subtotal -
            couponDetails.discountAmount +
            deliveryCharge;

        const order = await Order.create({

            user: userId,

            items: orderItems,

            shippingAddress: {
                fullName: address.fullName,
                phone: address.phone,
                street: address.street,
                city: address.city,
                state: address.state,
                pincode: address.pincode,
                country: address.country,
            },

            subtotal,

            coupon: couponDetails.coupon,
            couponCode: couponDetails.couponCode,
            discountAmount: couponDetails.discountAmount,
            couponUsageCounted: false,

            deliveryCharge,
            totalAmount,

            paymentMethod: "COD",
            paymentStatus: "Pending",
            orderStatus: "Pending",

            // Initial order history
            statusHistory: [
                {
                    status: "Pending",
                    note: "Your order has been placed successfully.",
                    updatedAt: new Date(),
                },
            ],
        });

        await countCouponUsageOnce(order._id);

        // Clear cart
        await Cart.findOneAndUpdate(
            { user: userId },
            {
                $set: {
                    items: [],
                    totalPrice: 0,
                },
            }
        );

        return res.status(201).json({
            success: true,
            message: "Order placed successfully",
            order,
        });

    } catch (error) {

        console.error("Create order error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message,
        });
    }
};


// ==========================================
// CREATE RAZORPAY ORDER
// ==========================================

export const createRazorpayOrder = async (req, res) => {

    try {

        const userId = req.user._id;

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        const address =
            req.body.shippingAddress || user.address;

        if (
            !address?.fullName ||
            !address?.phone ||
            !address?.street ||
            !address?.city ||
            !address?.state ||
            !address?.pincode
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide complete shipping details",
            });
        }

        const cart = await Cart.findOne({
            user: userId,
        }).populate("items.product");

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your cart is empty",
            });
        }

        const orderItems = cart.items.map((item) => {

            if (!item.product) {
                throw new Error("Product not found");
            }

            const product = item.product;

            const price =
                item.price ??
                (
                    product.discountPrice != null &&
                        product.discountPrice < product.price
                        ? product.discountPrice
                        : product.price
                );

            return {
                product: product._id,
                productName: product.productName,
                image: product.images?.[0] || "",
                price,
                quantity: item.quantity,
            };
        });

        const subtotal = orderItems.reduce(
            (total, item) =>
                total + item.price * item.quantity,
            0
        );

        const couponDetails = await calculateCouponDiscount(
            req.body.couponCode,
            subtotal
        );

        const deliveryCharge = subtotal >= 999 ? 0 : 50;

        const totalAmount =
            subtotal -
            couponDetails.discountAmount +
            deliveryCharge;

        const razorpayOrder = await razorpay.orders.create({

            amount: Math.round(totalAmount * 100),
            currency: "INR",
            receipt: `cartvia_${Date.now()}`,
        });

        const order = await Order.create({

            user: userId,

            items: orderItems,

            shippingAddress: address,

            subtotal,

            coupon: couponDetails.coupon,
            couponCode: couponDetails.couponCode,
            discountAmount: couponDetails.discountAmount,
            couponUsageCounted: false,

            deliveryCharge,
            totalAmount,

            paymentMethod: "Razorpay",
            paymentStatus: "Pending",
            orderStatus: "Pending",

            razorpayOrderId: razorpayOrder.id,

            // Initial order history
            statusHistory: [
                {
                    status: "Pending",
                    note: "Your order has been placed. Waiting for payment confirmation.",
                    updatedAt: new Date(),
                },
            ],
        });

        return res.status(201).json({
            success: true,
            message: "Razorpay order created successfully",
            order,
            razorpayOrder,
            keyId: process.env.RAZORPAY_KEY_ID,
        });

    } catch (error) {

        console.error("Razorpay order error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to create Razorpay order",
        });
    }
};


// ==========================================
// VERIFY RAZORPAY PAYMENT
// ==========================================

export const verifyRazorpayPayment = async (req, res) => {

    try {

        const userId = req.user._id;

        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
        } = req.body;

        if (
            !razorpay_order_id ||
            !razorpay_payment_id ||
            !razorpay_signature
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment details are missing",
            });
        }

        const order = await Order.findOne({
            razorpayOrderId: razorpay_order_id,
            user: userId,
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        if (order.paymentStatus === "Paid") {
            return res.status(200).json({
                success: true,
                message: "Payment already verified",
                order,
            });
        }

        const generatedSignature = crypto
            .createHmac(
                "sha256",
                process.env.RAZORPAY_KEY_SECRET
            )
            .update(
                `${order.razorpayOrderId}|${razorpay_payment_id}`
            )
            .digest("hex");

        const generatedBuffer = Buffer.from(
            generatedSignature,
            "hex"
        );

        const receivedBuffer = Buffer.from(
            razorpay_signature,
            "hex"
        );

        const isSignatureValid =
            /^[a-f0-9]{64}$/i.test(razorpay_signature) &&
            generatedBuffer.length === receivedBuffer.length &&
            crypto.timingSafeEqual(
                generatedBuffer,
                receivedBuffer
            );

        if (!isSignatureValid) {
            return res.status(400).json({
                success: false,
                message: "Payment verification failed",
            });
        }

        const payment = await razorpay.payments.fetch(
            razorpay_payment_id
        );

        if (
            payment.order_id !== order.razorpayOrderId ||
            payment.status !== "captured" ||
            payment.amount !== Math.round(order.totalAmount * 100) ||
            payment.currency !== "INR"
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment is not successfully captured",
            });
        }

        order.razorpayPaymentId = razorpay_payment_id;
        order.razorpaySignature = razorpay_signature;
        order.paymentStatus = "Paid";
        order.orderStatus = "Confirmed";

        // Add status history
        addStatusHistory(
            order,
            "Confirmed",
            "Payment successful. Your order has been confirmed."
        );

        await order.save();

        await countCouponUsageOnce(order._id);

        // Clear cart
        await Cart.findOneAndUpdate(
            { user: userId },
            {
                $set: {
                    items: [],
                    totalPrice: 0,
                },
            }
        );

        return res.status(200).json({
            success: true,
            message: "Payment verified successfully",
            order,
        });

    } catch (error) {

        console.error("Payment verification error:", error);

        return res.status(500).json({
            success: false,
            message: "Payment verification failed",
        });
    }
};


// ==========================================
// RECORD FAILED RAZORPAY PAYMENT
// ==========================================

export const recordRazorpayPaymentFailure = async (req, res) => {

    try {

        const userId = req.user._id;

        const {
            razorpay_payment_id,
            razorpay_order_id,
        } = req.body;

        if (!razorpay_payment_id || !razorpay_order_id) {
            return res.status(400).json({
                success: false,
                message: "Payment details are missing",
            });
        }

        const order = await Order.findOne({
            user: userId,
            razorpayOrderId: razorpay_order_id,
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        if (order.paymentStatus === "Paid") {
            return res.status(200).json({
                success: true,
                message: "Payment is already successful",
            });
        }

        const payment = await razorpay.payments.fetch(
            razorpay_payment_id
        );

        if (
            payment.order_id !== order.razorpayOrderId ||
            payment.status !== "failed" ||
            payment.amount !== Math.round(order.totalAmount * 100) ||
            payment.currency !== "INR"
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment failure could not be verified",
            });
        }

        order.razorpayPaymentId = razorpay_payment_id;
        order.paymentStatus = "Failed";

        await order.save();

        return res.status(200).json({
            success: true,
            message: "Failed payment recorded successfully",
            order,
        });

    } catch (error) {

        console.error("Failed payment recording error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to record failed payment",
        });
    }
};


// ==========================================
// RAZORPAY WEBHOOK
// ==========================================

export const razorpayWebhook = async (req, res) => {

    try {

        const webhookSignature =
            req.headers["x-razorpay-signature"];

        if (!webhookSignature || !Buffer.isBuffer(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Invalid webhook request",
            });
        }

        const generatedSignature = crypto
            .createHmac(
                "sha256",
                process.env.RAZORPAY_WEBHOOK_SECRET
            )
            .update(req.body)
            .digest("hex");

        const generatedBuffer = Buffer.from(
            generatedSignature,
            "hex"
        );

        const receivedBuffer = Buffer.from(
            webhookSignature,
            "hex"
        );

        const isSignatureValid =
            /^[a-f0-9]{64}$/i.test(webhookSignature) &&
            generatedBuffer.length === receivedBuffer.length &&
            crypto.timingSafeEqual(
                generatedBuffer,
                receivedBuffer
            );

        if (!isSignatureValid) {
            return res.status(400).json({
                success: false,
                message: "Invalid webhook signature",
            });
        }

        const event = JSON.parse(
            req.body.toString("utf8")
        );

        if (
            event.event === "payment.captured" ||
            event.event === "order.paid"
        ) {

            const payment = event.payload?.payment?.entity;

            if (!payment) {
                return res.status(400).json({
                    success: false,
                    message: "Payment details not found",
                });
            }

            const order = await Order.findOne({
                razorpayOrderId: payment.order_id,
            });

            if (!order) {
                return res.status(200).json({
                    success: true,
                    message: "Order not found. Event ignored.",
                });
            }

            if (
                payment.status !== "captured" ||
                payment.amount !== Math.round(order.totalAmount * 100) ||
                payment.currency !== "INR"
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Payment details do not match",
                });
            }

            if (order.paymentStatus !== "Paid") {

                order.razorpayPaymentId = payment.id;
                order.paymentStatus = "Paid";
                order.orderStatus = "Confirmed";

                // Add status history
                addStatusHistory(
                    order,
                    "Confirmed",
                    "Payment successful. Your order has been confirmed."
                );

                await order.save();

                await countCouponUsageOnce(order._id);

                await Cart.findOneAndUpdate(
                    { user: order.user },
                    {
                        $set: {
                            items: [],
                            totalPrice: 0,
                        },
                    }
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: "Webhook processed successfully",
        });

    } catch (error) {

        console.error("Razorpay webhook error:", error);

        return res.status(500).json({
            success: false,
            message: "Webhook processing failed",
        });
    }
};


// ==========================================
// GET ALL ORDERS (ADMIN)
// ==========================================

export const getAllOrders = async (req, res) => {

    try {

        const orders = await Order.find()
            .populate("user", "name email phone")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: orders.length,
            orders,
        });

    } catch (error) {

        console.error("Get all orders error:", error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// ==========================================
// GET SINGLE ORDER DETAILS (ADMIN)
// ==========================================

export const getOrderById = async (req, res) => {

    try {

        const { id } = req.params;

        const order = await Order.findById(id)
            .populate("user", "name email phone");

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        return res.status(200).json({
            success: true,
            order,
        });

    } catch (error) {

        console.error("Get order error:", error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// ==========================================
// UPDATE ORDER STATUS (ADMIN)
// ==========================================

export const updateOrderStatus = async (req, res) => {

    try {

        const { id } = req.params;

        const { orderStatus, note } = req.body;

        const allowedStatuses = [
            "Pending",
            "Confirmed",
            "Processing",
            "Shipped",
            "Delivered",
            "Cancelled",
        ];

        if (!allowedStatuses.includes(orderStatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status",
            });
        }

        const order = await Order.findById(id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        // Only save history when status actually changes
        if (order.orderStatus !== orderStatus) {

            order.orderStatus = orderStatus;

            addStatusHistory(
                order,
                orderStatus,
                note?.trim() || getStatusNote(orderStatus)
            );

            await order.save();
        }

        await order.populate("user", "name email phone");

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            order,
        });

    } catch (error) {

        console.error("Update order status error:", error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// ==========================================
// GET LOGGED-IN CUSTOMER ORDERS
// ==========================================

export const getMyOrders = async (req, res) => {

    try {

        const userId = req.user._id;

        const orders = await Order.find({
            user: userId,
        }).sort({
            createdAt: -1,
        });

        return res.status(200).json({
            success: true,
            count: orders.length,
            orders,
        });

    } catch (error) {

        console.error("Get My Orders Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch your orders",
        });
    }
};