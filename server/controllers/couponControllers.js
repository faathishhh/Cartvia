import Coupon from "../models/couponModel.js";

// Check whether the logged-in user is an admin
const checkAdmin = (req, res) => {
    if (req.user?.role !== "admin") {
        res.status(403).json({
            message: "Access denied. Admin only.",
        });
        return false;
    }

    return true;
};


// GET ALL COUPONS
export const getCoupons = async (req, res) => {
    try {
        if (!checkAdmin(req, res)) return;

        const coupons = await Coupon.find().sort({ createdAt: -1 });

        res.status(200).json({
            coupons,
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};


// CREATE COUPON
export const createCoupon = async (req, res) => {
    try {
        if (!checkAdmin(req, res)) return;

        const {
            code,
            discountType,
            discountValue,
            minOrderAmount,
            maxDiscount,
            usageLimit,
            expiryDate,
        } = req.body;

        if (
            !code ||
            !discountType ||
            !discountValue ||
            !expiryDate
        ) {
            return res.status(400).json({
                message: "Please provide all required fields.",
            });
        }

        const existingCoupon = await Coupon.findOne({
            code: code.toUpperCase(),
        });

        if (existingCoupon) {
            return res.status(400).json({
                message: "Coupon code already exists.",
            });
        }

        const coupon = await Coupon.create({
            code: code.toUpperCase(),
            discountType,
            discountValue,
            minOrderAmount,
            maxDiscount,
            usageLimit,
            expiryDate,
        });

        res.status(201).json({
            message: "Coupon created successfully.",
            coupon,
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};


// UPDATE COUPON
export const updateCoupon = async (req, res) => {
    try {
        if (!checkAdmin(req, res)) return;

        const { couponId } = req.params;

        const updatedData = { ...req.body };

        if (updatedData.code) {
            updatedData.code = updatedData.code.toUpperCase();
        }

        const coupon = await Coupon.findByIdAndUpdate(
            couponId,
            updatedData,
            {
                new: true,
                runValidators: true,
            }
        );

        if (!coupon) {
            return res.status(404).json({
                message: "Coupon not found.",
            });
        }

        res.status(200).json({
            message: "Coupon updated successfully.",
            coupon,
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};


// DELETE COUPON
export const deleteCoupon = async (req, res) => {
    try {
        if (!checkAdmin(req, res)) return;

        const coupon = await Coupon.findByIdAndDelete(
            req.params.couponId
        );

        if (!coupon) {
            return res.status(404).json({
                message: "Coupon not found.",
            });
        }

        res.status(200).json({
            message: "Coupon deleted successfully.",
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};


// VALIDATE COUPON
export const validateCoupon = async (req, res) => {
    try {
        const { code, orderAmount } = req.body;

        if (!code || orderAmount == null || !Number.isFinite(Number(orderAmount)) || Number(orderAmount) < 0) {
            return res.status(400).json({
                message: "Please provide a valid coupon code and order amount.",
            });
        }

        const coupon = await Coupon.findOne({
            code: code.trim().toUpperCase(),
        });

        if (!coupon || !coupon.isActive) {
            return res.status(404).json({
                message: "Invalid coupon code.",
            });
        }

        if (new Date(coupon.expiryDate) < new Date()) {
            return res.status(400).json({
                message: "This coupon has expired.",
            });
        }

        if (
            coupon.usageLimit !== null &&
            coupon.usedCount >= coupon.usageLimit
        ) {
            return res.status(400).json({
                message: "Coupon usage limit reached.",
            });
        }

        if (Number(orderAmount) < coupon.minOrderAmount) {
            return res.status(400).json({
                message: `Minimum order amount is ₹${coupon.minOrderAmount}.`,
            });
        }

        let discount = 0;

        if (coupon.discountType === "percentage") {
            discount = (Number(orderAmount) * coupon.discountValue) / 100;

            if (coupon.maxDiscount !== null) {
                discount = Math.min(discount, coupon.maxDiscount);
            }
        } else {
            discount = coupon.discountValue;
        }

        discount = Math.min(discount, Number(orderAmount));

        res.status(200).json({
            success: true,
            message: "Coupon applied successfully!",
            couponCode: coupon.code,
            discount,
            finalAmount: Number(orderAmount) - discount,
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};