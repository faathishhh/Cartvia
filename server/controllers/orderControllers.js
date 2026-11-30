import Order from "../models/orderModel.js";
import Cart from "../models/cartModel.js";
import User from "../models/userModel.js";
import razorpay from "../config/razorpay.js";
import crypto from "crypto";





// Place Order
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

        const address = req.body.shippingAddress || user.address;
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
                throw new Error("A product in your cart is no longer available");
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
            (total, item) => total + item.price * item.quantity,
            0
        );

        const deliveryCharge = subtotal >= 999 ? 0 : 50;

        const totalAmount = subtotal + deliveryCharge;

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
            deliveryCharge,
            totalAmount,
            paymentMethod: "COD",
            paymentStatus: "Pending",
            orderStatus: "Pending",
        });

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

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};






// Create Razorpay Order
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

        const address = req.body.shippingAddress || user.address;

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
                price: price,
                quantity: item.quantity,
            };
        });

        const subtotal = orderItems.reduce(
            (total, item) =>
                total + item.price * item.quantity,
            0
        );

        const deliveryCharge = subtotal >= 999 ? 0 : 50;

        const totalAmount = subtotal + deliveryCharge;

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
            deliveryCharge,
            totalAmount,
            paymentMethod: "Razorpay",
            paymentStatus: "Pending",
            orderStatus: "Pending",
            razorpayOrderId: razorpayOrder.id,
        });

        res.status(201).json({
            success: true,
            message: "Razorpay order created successfully",
            order,
            razorpayOrder,
            keyId: process.env.RAZORPAY_KEY_ID,
        });

    } catch (error) {
        console.error("Razorpay order error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create Razorpay order",
        });
    }
};






// Verify Razorpay Payment
export const verifyRazorpayPayment = async (req, res) => {
    try {
        const userId = req.user._id;

        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
        } = req.body;

        // Check required payment details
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

        // Find order belonging to the logged-in user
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

        // Check whether payment is already verified
        if (order.paymentStatus === "Paid") {
            return res.status(200).json({
                success: true,
                message: "Payment already verified",
                order,
            });
        }

        // Generate expected Razorpay signature
        const generatedSignature = crypto
            .createHmac(
                "sha256",
                process.env.RAZORPAY_KEY_SECRET
            )
            .update(
                `${order.razorpayOrderId}|${razorpay_payment_id}`
            )
            .digest("hex");

        // Convert signatures into buffers
        const generatedBuffer = Buffer.from(
            generatedSignature,
            "hex"
        );

        const receivedBuffer = Buffer.from(
            razorpay_signature,
            "hex"
        );

        // Compare signatures safely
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

        // Fetch actual payment details from Razorpay
        const payment = await razorpay.payments.fetch(
            razorpay_payment_id
        );

        // Verify payment details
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

        // Update order payment details
        order.razorpayPaymentId = razorpay_payment_id;
        order.razorpaySignature = razorpay_signature;
        order.paymentStatus = "Paid";
        order.orderStatus = "Confirmed";

        await order.save();

        // Clear user's cart after successful payment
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



// Razorpay Webhook
export const razorpayWebhook = async (req, res) => {
    try {
        // Get webhook signature
        const webhookSignature = req.headers["x-razorpay-signature"];

        if (!webhookSignature || !Buffer.isBuffer(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Invalid webhook request",
            });
        }

        // Generate expected signature using raw request body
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

        // Verify webhook signature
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

        // Parse verified webhook body
        const event = JSON.parse(req.body.toString("utf8"));

        // Handle successful payment events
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

            // Find corresponding CARTVIA order
            const order = await Order.findOne({
                razorpayOrderId: payment.order_id,
            });

            if (!order) {
                return res.status(200).json({
                    success: true,
                    message: "Order not found. Event ignored.",
                });
            }

            // Verify payment details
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

            // Update only if payment is not already completed
            if (order.paymentStatus !== "Paid") {
                order.razorpayPaymentId = payment.id;
                order.paymentStatus = "Paid";
                order.orderStatus = "Confirmed";

                await order.save();

                // Clear cart after successful payment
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





// Get All Orders (Admin)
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




// Get Single Order Details (Admin)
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


// Update Order Status (Admin)
export const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { orderStatus } = req.body;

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

        const order = await Order.findByIdAndUpdate(
            id,
            { orderStatus },
            { new: true, runValidators: true }
        ).populate("user", "name email phone");

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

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


// Get logged-in customer's orders
export const getMyOrders = async (req, res) => {
    try {
        const userId = req.user._id;

        const orders = await Order.find({ user: userId })
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: orders.length,
            orders,
        });

    } catch (error) {
        console.error("Get My Orders Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch your orders",
        });
    }
};





