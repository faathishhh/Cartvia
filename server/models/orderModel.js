import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            required: true,
        },

        items: [
            {
                product: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "products",
                    required: true,
                },

                productName: {
                    type: String,
                    required: true,
                },

                image: {
                    type: String,
                    required: true,
                },

                price: {
                    type: Number,
                    required: true,
                },

                quantity: {
                    type: Number,
                    required: true,
                },
            },
        ],

        shippingAddress: {
            type: Object,
            required: true,
        },

        subtotal: {
            type: Number,
            required: true,
        },

        coupon: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "coupons",
            default: null,
        },

        couponCode: {
            type: String,
            default: "",
        },

        discountAmount: {
            type: Number,
            default: 0,
        },

        couponUsageCounted: {
            type: Boolean,
            default: false,
        },

        deliveryCharge: {
            type: Number,
            default: 0,
        },

        totalAmount: {
            type: Number,
            required: true,
        },

        paymentMethod: {
            type: String,
            enum: ["COD", "Razorpay"],
            required: true,
        },

        razorpayOrderId: {
            type: String,
            default: "",
        },

        razorpayPaymentId: {
            type: String,
            default: "",
        },

        razorpaySignature: {
            type: String,
            default: "",
        },

        paymentStatus: {
            type: String,
            enum: ["Pending", "Paid", "Failed", "Refunded"],
            default: "Pending",
        },

        orderStatus: {
            type: String,
            enum: [
                "Pending",
                "Confirmed",
                "Processing",
                "Shipped",
                "Delivered",
                "Cancelled",
            ],
            default: "Pending",
        },

        // NEW: Order status history
        statusHistory: [
            {
                status: {
                    type: String,
                    enum: [
                        "Pending",
                        "Confirmed",
                        "Processing",
                        "Shipped",
                        "Delivered",
                        "Cancelled",
                    ],
                    required: true,
                },

                note: {
                    type: String,
                    default: "",
                },

                updatedAt: {
                    type: Date,
                    default: Date.now,
                },
            },
        ],
    },
    {
        timestamps: true,
    }
);

const Order = mongoose.model("orders", orderSchema);

export default Order;