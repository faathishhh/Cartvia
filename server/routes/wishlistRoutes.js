import express from "express";

import authenticate from "../middlewares/authMiddleware.js";
import { addToWishlist, getWishlist, removeFromWishlist } from "../controllers/wishlistControllers.js";



const router = express.Router();

// Get Wishlist
router.get("/wishlist", authenticate, getWishlist);

// Add Product
router.post("/wishlist", authenticate, addToWishlist);

// Remove Product
router.delete("/wishlist/:productId", authenticate, removeFromWishlist);

export default router;