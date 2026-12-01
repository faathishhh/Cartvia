import Product from "../models/productsModel.js";
import Cart from "../models/cartModel.js";


// ==========================================
// ADD PRODUCT TO CART
// ==========================================

export const addToCart = async (req, res) => {
    try {
        const userId = req.user._id;

        // Accept productId from frontend
        const { productId, id, quantity = 1 } = req.body;

        const productID = productId || id;

        if (!productID) {
            return res.status(400).json({
                success: false,
                message: "Product ID is required",
            });
        }

        if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid product quantity",
            });
        }

        // Find product
        const product = await Product.findById(productID);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        // Calculate actual selling price
        const price =
            product.discountPrice != null &&
                product.discountPrice < product.price
                ? product.discountPrice
                : product.price;

        // Find user's cart
        let cart = await Cart.findOne({
            user: userId,
        });

        // Create new cart if it doesn't exist
        if (!cart) {
            cart = await Cart.create({
                user: userId,
                items: [
                    {
                        product: productID,
                        price,
                        quantity: Number(quantity),
                    },
                ],
                totalPrice: price * Number(quantity),
            });

            return res.status(201).json({
                success: true,
                message: "Product added to cart",
                cart,
            });
        }

        // Check if product already exists
        const existingItem = cart.items.find(
            (item) => item.product.toString() === productID.toString()
        );

        if (existingItem) {
            existingItem.quantity += Number(quantity);
        } else {
            cart.items.push({
                product: productID,
                price,
                quantity: Number(quantity),
            });
        }

        // Recalculate cart total
        cart.totalPrice = cart.items.reduce(
            (total, item) => total + item.price * item.quantity,
            0
        );

        await cart.save();

        return res.status(200).json({
            success: true,
            message: "Product added to cart",
            cart,
        });

    } catch (error) {
        console.error("Add to cart error:", error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// ==========================================
// GET USER CART
// ==========================================

export const getUserCart = async (req, res) => {
    try {
        const userCart = await Cart.findOne({
            user: req.user._id,
        }).populate("items.product");

        if (!userCart || userCart.items.length === 0) {
            return res.status(200).json({
                success: true,
                cart: userCart,
                subtotal: 0,
                originalTotal: 0,
                savings: 0,
                delivery: 0,
                total: 0,
            });
        }

        const subtotal = userCart.items.reduce(
            (total, item) =>
                total + item.price * item.quantity,
            0
        );

        const originalTotal = userCart.items.reduce(
            (total, item) => {
                return total +
                    ((item.product?.price ?? item.price) * item.quantity);
            },
            0
        );

        const savings = originalTotal - subtotal;

        const delivery = subtotal >= 999 ? 0 : 50;

        const total = subtotal + delivery;

        return res.status(200).json({
            success: true,
            cart: userCart,
            subtotal,
            originalTotal,
            savings,
            delivery,
            total,
        });

    } catch (error) {
        console.error("Get cart error:", error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// ==========================================
// REMOVE PRODUCT FROM CART
// ==========================================

export const removeFromCart = async (req, res) => {
    try {
        const { prodId } = req.params;

        const userCart = await Cart.findOne({
            user: req.user._id,
        });

        if (!userCart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found",
            });
        }

        userCart.items = userCart.items.filter(
            (item) => item.product.toString() !== prodId
        );

        userCart.totalPrice = userCart.items.reduce(
            (total, item) =>
                total + item.price * item.quantity,
            0
        );

        await userCart.save();

        return res.status(200).json({
            success: true,
            message: "Product removed from cart",
        });

    } catch (error) {
        console.error("Remove cart error:", error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// ==========================================
// UPDATE PRODUCT QUANTITY
// ==========================================

export const updateQuantity = async (req, res) => {
    try {
        const { prodId, action } = req.params;

        if (!["increment", "decrement"].includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Invalid quantity action",
            });
        }

        const userCart = await Cart.findOne({
            user: req.user._id,
        });

        if (!userCart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found",
            });
        }

        const item = userCart.items.find(
            (item) => item.product.toString() === prodId
        );

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Product not found in cart",
            });
        }

        if (action === "increment") {
            item.quantity += 1;
        } else {
            if (item.quantity <= 1) {
                return res.status(400).json({
                    success: false,
                    message: "Minimum quantity is 1",
                });
            }

            item.quantity -= 1;
        }

        userCart.totalPrice = userCart.items.reduce(
            (total, item) =>
                total + item.price * item.quantity,
            0
        );

        await userCart.save();

        return res.status(200).json({
            success: true,
            message: "Cart quantity updated",
        });

    } catch (error) {
        console.error("Update quantity error:", error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};