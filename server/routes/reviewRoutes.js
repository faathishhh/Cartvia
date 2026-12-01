import express from "express";

import authenticate from "../middlewares/authMiddleware.js";
import { createReview, deleteReview, getProductReviews, updateReview } from "../controllers/reviewControllers.js";



const router = express.Router();


// Get all reviews for a product
router.get("/reviews/:productId", getProductReviews);


// Submit a review
router.post("/reviews", authenticate, createReview);


// Update your review
router.put("/reviews/:reviewId", authenticate, updateReview);


// Delete your review
router.delete("/reviews/:reviewId", authenticate, deleteReview);


export default router;