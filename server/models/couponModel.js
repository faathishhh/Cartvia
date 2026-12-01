import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
    {
        code: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true,
        },

        discountType: {
            type: String,
            enum: ["percentage", "fixed"],
            required: true,
        },

        discountValue: {
            type: Number,
            required: true,
            min: 1,
        },

        minOrderAmount: {
            type: Number,
            default: 0,
        },

        maxDiscount: {
            type: Number,
            default: null,
        },

        usageLimit: {
            type: Number,
            default: null,
        },

        usedCount: {
            type: Number,
            default: 0,
        },

        expiryDate: {
            type: Date,
            required: true,
        },

        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

const Coupon = mongoose.model("coupons", couponSchema);

export default Coupon;