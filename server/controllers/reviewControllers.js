import Review from "../models/reviewModel.js";
import Product from "../models/productsModel.js";


// Update Product Average Rating
const updateProductRating = async (productId) => {

    const reviews = await Review.find({
        product: productId,
        isVisible: true,
    });

    const numReviews = reviews.length;

    const ratings =
        numReviews === 0
            ? 0
            : reviews.reduce((total, review) => {
                return total + review.rating;
            }, 0) / numReviews;

    await Product.findByIdAndUpdate(productId, {
        ratings: Number(ratings.toFixed(1)),
        numReviews,
    });

};


// CREATE REVIEW
export const createReview = async (req, res) => {

    try {

        const userId = req.user._id;
        const { productId, rating, comment } = req.body;

        // Validate fields
        if (!productId || !rating || !comment) {
            return res.status(400).json({
                success: false,
                message: "Please provide rating and comment",
            });
        }

        if (!Number.isInteger(Number(rating)) ||
            Number(rating) < 1 ||
            Number(rating) > 5) {

            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5",
            });

        }

        // Check product
        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        // Check existing review
        const existingReview = await Review.findOne({
            user: userId,
            product: productId,
        });

        if (existingReview) {
            return res.status(400).json({
                success: false,
                message: "You have already reviewed this product",
            });
        }

        // Create review
        const review = await Review.create({
            user: userId,
            product: productId,
            rating: Number(rating),
            comment,
        });

        // Update product rating
        await updateProductRating(productId);

        return res.status(201).json({
            success: true,
            message: "Review submitted successfully",
            review,
        });

    } catch (error) {

        console.error("Create review error:", error);

        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "You have already reviewed this product",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to submit review",
        });

    }

};


// GET PRODUCT REVIEWS
export const getProductReviews = async (req, res) => {

    try {

        const { productId } = req.params;

        const reviews = await Review.find({
            product: productId,
            isVisible: true,
        })
            .populate("user", "name")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: reviews.length,
            reviews,
        });

    } catch (error) {

        console.error("Get reviews error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch reviews",
        });

    }

};


// UPDATE REVIEW
export const updateReview = async (req, res) => {

    try {

        const userId = req.user._id;
        const { reviewId } = req.params;
        const { rating, comment } = req.body;

        if (
            !Number.isInteger(Number(rating)) ||
            Number(rating) < 1 ||
            Number(rating) > 5 ||
            typeof comment !== "string" ||
            comment.trim().length < 3 ||
            comment.trim().length > 1000
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid rating and comment",
            });
        }

        const review = await Review.findOne({
            _id: reviewId,
            user: userId,
        });

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found or you are not allowed to edit it",
            });
        }

        review.rating = Number(rating);
        review.comment = comment.trim();

        await review.save();

        await updateProductRating(review.product);

        return res.status(200).json({
            success: true,
            message: "Review updated successfully",
            review,
        });

    } catch (error) {

        console.error("Update review error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update review",
        });

    }

};


// DELETE REVIEW
export const deleteReview = async (req, res) => {

    try {

        const userId = req.user._id;
        const { reviewId } = req.params;

        const review = await Review.findOne({
            _id: reviewId,
            user: userId,
        });

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found or you are not allowed to delete it",
            });
        }

        const productId = review.product;

        await review.deleteOne();

        await updateProductRating(productId);

        return res.status(200).json({
            success: true,
            message: "Review deleted successfully",
        });

    } catch (error) {

        console.error("Delete review error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete review",
        });

    }

};