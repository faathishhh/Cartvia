import { useState, useEffect, useCallback } from "react";
import { Link, useParams } from "react-router-dom";

import {
    ShoppingCart,
    Heart,
    Star,
    Truck,
    ShieldCheck,
    RotateCcw,
    Minus,
    Plus,
    ArrowLeft,
    Check,
    Pencil,
    Trash2,
    Send,
    X,
    GitCompareArrows,
} from "lucide-react";

import toast from "react-hot-toast";

import API_URL from "../config/api";
import { useAuth } from "../context/AuthContext";

const ProductDetails = () => {
    const { id } = useParams();
    const { user, loading: authLoading } = useAuth();

    // Product states
    const [product, setProduct] = useState(null);
    const [allProducts, setAllProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Product selection states
    const [selectedImage, setSelectedImage] = useState("");
    const [selectedColor, setSelectedColor] = useState("");
    const [selectedSize, setSelectedSize] = useState("");
    const [quantity, setQuantity] = useState(1);

    // Wishlist state
    const [isFavorite, setIsFavorite] = useState(false);

    // Compare state
    const [compareProducts, setCompareProducts] = useState(() => {
        try {
            const savedProducts = JSON.parse(
                localStorage.getItem("cartviaCompareProducts") || "[]"
            );

            return Array.isArray(savedProducts)
                ? savedProducts
                : [];

        } catch {
            return [];
        }
    });

    // Review states
    const [reviews, setReviews] = useState([]);
    const [reviewsLoading, setReviewsLoading] = useState(true);

    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] = useState("");
    const [submittingReview, setSubmittingReview] = useState(false);

    // Edit review states
    const [editingReviewId, setEditingReviewId] = useState(null);
    const [editRating, setEditRating] = useState(5);
    const [editComment, setEditComment] = useState("");
    const [updatingReview, setUpdatingReview] = useState(false);

    // =========================================
    // FETCH PRODUCT
    // =========================================

    const fetchProduct = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const res = await fetch(`${API_URL}/products`);
            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to load products"
                );
            }

            const products = data.products || [];

            setAllProducts(products);

            const selectedProduct = products.find(
                (item) => item._id === id
            );

            if (!selectedProduct) {
                setProduct(null);
                return;
            }

            setProduct(selectedProduct);

            setSelectedImage(
                selectedProduct.images?.[0] || ""
            );

            setSelectedColor(
                selectedProduct.colors?.[0] || "Default"
            );

            setSelectedSize(
                selectedProduct.sizes?.[0] || "Standard"
            );

        } catch (error) {
            console.error("Product Details Error:", error);

            setError(
                error.message || "Something went wrong"
            );

        } finally {
            setLoading(false);
        }
    }, [id]);

    // =========================================
    // FETCH REVIEWS
    // =========================================

    const fetchReviews = useCallback(async () => {
        try {
            setReviewsLoading(true);

            const res = await fetch(
                `${API_URL}/reviews/${id}`
            );

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to load reviews"
                );
            }

            setReviews(data.reviews || []);

        } catch (error) {
            console.error("Fetch Reviews Error:", error);
            toast.error(error.message);

        } finally {
            setReviewsLoading(false);
        }
    }, [id]);

    // Initial fetch
    useEffect(() => {
        setQuantity(1);
        setEditingReviewId(null);

        fetchProduct();
        fetchReviews();
    }, [fetchProduct, fetchReviews]);

    // =====================================
    // SAVE RECENTLY VIEWED PRODUCTS
    // =====================================

    useEffect(() => {
        if (!product || !product._id) return;

        try {
            const savedProducts = JSON.parse(
                localStorage.getItem("cartviaRecentlyViewed") || "[]"
            );

            const filteredProducts = savedProducts.filter(
                (item) => item._id !== product._id
            );

            const updatedProducts = [
                {
                    _id: product._id,
                    productName: product.productName,
                    brand: product.brand,
                    category: product.category,
                    images: product.images,
                    price: product.price,
                    discountPrice: product.discountPrice,
                    ratings: product.ratings,
                    numReviews: product.numReviews,
                    isFeatured: product.isFeatured,
                },
                ...filteredProducts,
            ].slice(0, 6);

            localStorage.setItem(
                "cartviaRecentlyViewed",
                JSON.stringify(updatedProducts)
            );

        } catch (error) {
            console.error("Recently Viewed Error:", error);
        }

    }, [product]);

    // =========================================
    // SYNC COMPARE PRODUCTS
    // =========================================

    useEffect(() => {
        const syncCompareProducts = () => {
            try {
                const savedProducts = JSON.parse(
                    localStorage.getItem("cartviaCompareProducts") || "[]"
                );

                setCompareProducts(
                    Array.isArray(savedProducts)
                        ? savedProducts
                        : []
                );

            } catch (error) {
                console.error("Compare Sync Error:", error);
                setCompareProducts([]);
            }
        };

        window.addEventListener(
            "compareUpdated",
            syncCompareProducts
        );

        return () => {
            window.removeEventListener(
                "compareUpdated",
                syncCompareProducts
            );
        };

    }, []);

    // =========================================
    // FETCH WISHLIST STATUS
    // =========================================

    useEffect(() => {
        const fetchWishlistStatus = async () => {
            try {
                const res = await fetch(`${API_URL}/wishlist`, {
                    credentials: "include",
                });

                const data = await res.json();

                if (res.ok && data.success) {
                    const wishlistProducts =
                        data.wishlist?.products || [];

                    const isAdded = wishlistProducts.some(
                        (item) => (item._id || item) === id
                    );

                    setIsFavorite(isAdded);
                }

            } catch (error) {
                console.error("Wishlist Status Error:", error);
            }
        };

        fetchWishlistStatus();
    }, [id]);

    // =========================================
    // ADD TO CART
    // =========================================

    const handleAddToCart = async () => {
        if (product.stock === 0) {
            toast.error("Sorry! This product is out of stock.");
            return;
        }

        try {
            const res = await fetch(`${API_URL}/add-to-cart`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                    id: product._id,
                    price: finalPrice,
                    quantity,
                }),
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to add product"
                );
            }

            toast.success("Product added to cart successfully!");

            window.dispatchEvent(new Event("cartUpdated"));

        } catch (error) {
            console.error("Add to Cart Error:", error);
            toast.error(error.message);
        }
    };

    // =========================================
    // ADD / REMOVE WISHLIST
    // =========================================

    const handleWishlist = async () => {
        try {
            const res = await fetch(
                isFavorite
                    ? `${API_URL}/wishlist/${product._id}`
                    : `${API_URL}/wishlist`,
                {
                    method: isFavorite ? "DELETE" : "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    credentials: "include",

                    ...(!isFavorite && {
                        body: JSON.stringify({
                            productId: product._id,
                        }),
                    }),
                }
            );

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(
                    data.message || "Wishlist update failed"
                );
            }

            setIsFavorite(!isFavorite);

            window.dispatchEvent(new Event("wishlistUpdated"));

            toast.success(
                isFavorite
                    ? "Removed from wishlist!"
                    : "Added to wishlist successfully!"
            );

        } catch (error) {
            console.error("Wishlist Error:", error);
            toast.error(error.message);
        }
    };

    // =========================================
    // ADD / REMOVE COMPARE
    // =========================================

    const handleCompare = () => {
        const isAlreadyCompared = compareProducts.some(
            (item) => item._id === product._id
        );

        let updatedProducts;

        if (isAlreadyCompared) {

            updatedProducts = compareProducts.filter(
                (item) => item._id !== product._id
            );

            toast.success("Removed from comparison!");

        } else {

            if (compareProducts.length >= 3) {
                toast.error(
                    "You can compare a maximum of 3 products."
                );
                return;
            }

            updatedProducts = [
                ...compareProducts,
                product,
            ];

            toast.success("Added to comparison!");
        }

        setCompareProducts(updatedProducts);

        localStorage.setItem(
            "cartviaCompareProducts",
            JSON.stringify(updatedProducts)
        );

        window.dispatchEvent(new Event("compareUpdated"));
    };

    // =========================================
    // SUBMIT REVIEW
    // =========================================

    const handleSubmitReview = async (e) => {
        e.preventDefault();

        if (!user) {
            toast.error("Please login to submit a review.");
            return;
        }

        if (reviewComment.trim().length < 3) {
            toast.error(
                "Your review must contain at least 3 characters."
            );
            return;
        }

        try {
            setSubmittingReview(true);

            const res = await fetch(`${API_URL}/reviews`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                    productId: id,
                    rating: Number(reviewRating),
                    comment: reviewComment.trim(),
                }),
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to submit review"
                );
            }

            setReviewComment("");
            setReviewRating(5);

            toast.success("Review submitted successfully!");

            await fetchReviews();
            await fetchProduct();

        } catch (error) {
            console.error("Submit Review Error:", error);
            toast.error(error.message);

        } finally {
            setSubmittingReview(false);
        }
    };

    // =========================================
    // START EDITING REVIEW
    // =========================================

    const handleEditClick = (review) => {
        setEditingReviewId(review._id);
        setEditRating(review.rating);
        setEditComment(review.comment);
    };

    // =========================================
    // UPDATE REVIEW
    // =========================================

    const handleUpdateReview = async (reviewId) => {
        if (editComment.trim().length < 3) {
            toast.error(
                "Your review must contain at least 3 characters."
            );
            return;
        }

        try {
            setUpdatingReview(true);

            const res = await fetch(
                `${API_URL}/reviews/${reviewId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        rating: Number(editRating),
                        comment: editComment.trim(),
                    }),
                }
            );

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to update review"
                );
            }

            setEditingReviewId(null);
            setEditComment("");

            toast.success("Review updated successfully!");

            await fetchReviews();
            await fetchProduct();

        } catch (error) {
            console.error("Update Review Error:", error);
            toast.error(error.message);

        } finally {
            setUpdatingReview(false);
        }
    };

    // =========================================
    // DELETE REVIEW
    // =========================================

    const confirmDeleteReview = async (reviewId, toastId) => {
        toast.dismiss(toastId);

        try {
            const res = await fetch(
                `${API_URL}/reviews/${reviewId}`,
                {
                    method: "DELETE",
                    credentials: "include",
                }
            );

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to delete review"
                );
            }

            toast.success("Review deleted successfully!");

            setEditingReviewId(null);

            await fetchReviews();
            await fetchProduct();

        } catch (error) {
            console.error("Delete Review Error:", error);
            toast.error(error.message);
        }
    };

    // Hot Toast confirmation popup
    const handleDeleteReview = (reviewId) => {
        toast.custom(
            (t) => (
                <div className="bg-white shadow-xl rounded-2xl p-5 border border-gray-100 w-[340px]">

                    <h3 className="font-bold text-gray-800 text-lg">
                        Delete Review?
                    </h3>

                    <p className="text-sm text-gray-500 mt-2">
                        Are you sure you want to delete this review?
                    </p>

                    <div className="flex gap-3 mt-5">

                        <button
                            onClick={() => toast.dismiss(t.id)}
                            className="flex-1 border border-gray-200 rounded-lg py-2 text-gray-600 hover:bg-gray-50"
                        >
                            Cancel
                        </button>

                        <button
                            onClick={() =>
                                confirmDeleteReview(reviewId, t.id)
                            }
                            className="flex-1 bg-red-500 hover:bg-red-600 text-white rounded-lg py-2"
                        >
                            Delete
                        </button>

                    </div>
                </div>
            ),
            {
                duration: Infinity,
                position: "top-center",
            }
        );
    };

    // =========================================
    // STAR RATING COMPONENT
    // =========================================

    const renderStars = (
        rating,
        interactive = false,
        onSelect = null
    ) => {
        return (
            <div className="flex items-center gap-1">

                {[1, 2, 3, 4, 5].map((star) => (
                    <button
                        key={star}
                        type="button"
                        disabled={!interactive}
                        onClick={() => onSelect?.(star)}
                        className={
                            interactive
                                ? "cursor-pointer hover:scale-110 transition"
                                : "cursor-default"
                        }
                        aria-label={`${star} star`}
                    >
                        <Star
                            size={interactive ? 25 : 17}
                            className={
                                star <= rating
                                    ? "text-yellow-400 fill-yellow-400"
                                    : "text-gray-300"
                            }
                        />
                    </button>
                ))}

            </div>
        );
    };

    // =========================================
    // LOADING STATE
    // =========================================

    if (loading || authLoading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">

                <div className="w-12 h-12 border-4 border-violet-200 border-t-violet-700 rounded-full animate-spin"></div>

                <p className="text-violet-700 font-semibold mt-5">
                    Loading product details...
                </p>

            </div>
        );
    }

    // =========================================
    // ERROR STATE
    // =========================================

    if (error) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-5">

                <h1 className="text-2xl font-bold text-gray-800">
                    Unable to Load Product
                </h1>

                <p className="text-red-500 mt-3 text-center">
                    {error}
                </p>

                <Link
                    to="/products"
                    className="mt-6 bg-violet-700 text-white px-6 py-3 rounded-xl hover:bg-violet-800 transition"
                >
                    Back to Products
                </Link>

            </div>
        );
    }

    // =========================================
    // PRODUCT NOT FOUND
    // =========================================

    if (!product) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-5">

                <h1 className="text-3xl font-bold text-gray-800">
                    Product Not Found
                </h1>

                <p className="text-gray-500 mt-3">
                    Sorry, this product is not available.
                </p>

                <Link
                    to="/products"
                    className="mt-6 bg-violet-700 text-white px-6 py-3 rounded-xl hover:bg-violet-800 transition"
                >
                    Back to Products
                </Link>

            </div>
        );
    }

    // =========================================
    // PRODUCT DATA
    // =========================================

    const images = product.images || [];

    const colors = product.colors?.length
        ? product.colors
        : ["Default"];

    const sizes = product.sizes?.length
        ? product.sizes
        : ["Standard"];

    const hasDiscount =
        product.discountPrice != null &&
        product.discountPrice < product.price;

    const finalPrice = hasDiscount
        ? product.discountPrice
        : product.price;

    const discountPercentage = hasDiscount
        ? Math.round(
            ((product.price - finalPrice) / product.price) * 100
        )
        : 0;

    const isCompared = compareProducts.some(
        (item) => item._id === product._id
    );

    // =========================================
    // RELATED PRODUCTS
    // =========================================

    const relatedProducts = allProducts
        .filter(
            (item) =>
                item._id !== product._id &&
                item.category === product.category &&
                item.stock > 0
        )
        .slice(0, 4);

    // =========================================
    // JSX
    // =========================================

    return (
        <div className="min-h-screen bg-gray-50">

            {/* Breadcrumb */}
            <div className="max-w-7xl mx-auto px-6 py-6">

                <Link
                    to="/products"
                    className="inline-flex items-center gap-2 text-gray-500 hover:text-violet-600 transition"
                >
                    <ArrowLeft size={18} />
                    Back to Products
                </Link>

                <div className="text-sm text-gray-400 mt-4">
                    Home / Products / {product.category} /

                    <span className="text-violet-600 ml-1">
                        {product.productName}
                    </span>
                </div>

            </div>

            {/* Product Details */}
            <div className="max-w-7xl mx-auto px-6 pb-16">

                <div className="bg-white rounded-3xl shadow-sm p-6 md:p-10 grid grid-cols-1 lg:grid-cols-2 gap-12">

                    {/* Product Images */}
                    <div>

                        <div className="relative bg-gray-100 rounded-2xl overflow-hidden h-[350px] md:h-[500px] flex items-center justify-center">

                            {selectedImage ? (
                                <img
                                    src={selectedImage}
                                    alt={product.productName}
                                    className="w-full h-full object-contain p-6"
                                />
                            ) : (
                                <p className="text-gray-400">
                                    No image available
                                </p>
                            )}

                            {hasDiscount && (
                                <span className="absolute top-5 left-5 bg-violet-600 text-white text-sm font-semibold px-4 py-2 rounded-full">
                                    {discountPercentage}% OFF
                                </span>
                            )}

                            {/* Wishlist */}
                            <button
                                onClick={handleWishlist}
                                className="absolute top-5 right-5 bg-white p-3 rounded-full shadow hover:scale-110 transition"
                                aria-label="Toggle wishlist"
                            >
                                <Heart
                                    size={21}
                                    className={
                                        isFavorite
                                            ? "text-red-500 fill-red-500"
                                            : "text-gray-600"
                                    }
                                />
                            </button>

                        </div>

                        {/* Thumbnail Images */}
                        <div className="flex gap-4 mt-5 flex-wrap">

                            {images.map((image, index) => (
                                <button
                                    key={index}
                                    onClick={() => setSelectedImage(image)}
                                    className={`w-24 h-24 rounded-xl overflow-hidden border-2 transition ${selectedImage === image
                                            ? "border-violet-600"
                                            : "border-gray-200"
                                        }`}
                                >
                                    <img
                                        src={image}
                                        alt={`Product ${index + 1}`}
                                        className="w-full h-full object-cover"
                                    />
                                </button>
                            ))}

                        </div>

                    </div>

                    {/* Product Information */}
                    <div>

                        <p className="text-violet-600 font-semibold text-sm uppercase tracking-wider">
                            {product.brand}
                        </p>

                        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mt-3">
                            {product.productName}
                        </h1>

                        {/* Rating */}
                        <div className="flex items-center gap-3 mt-5">

                            <div className="flex items-center gap-1 text-yellow-500">
                                <Star size={18} fill="currentColor" />

                                <span className="font-semibold text-gray-800">
                                    {Number(product.ratings || 0).toFixed(1)}
                                </span>
                            </div>

                            <span className="text-gray-400 text-sm">
                                ({product.numReviews || 0} customer reviews)
                            </span>

                        </div>

                        {/* Price */}
                        <div className="flex items-center gap-4 mt-7 flex-wrap">

                            <span className="text-3xl font-bold text-violet-700">
                                ₹{finalPrice.toLocaleString("en-IN")}
                            </span>

                            {hasDiscount && (
                                <>
                                    <span className="text-xl text-gray-400 line-through">
                                        ₹{product.price.toLocaleString("en-IN")}
                                    </span>

                                    <span className="bg-green-100 text-green-700 text-sm font-semibold px-3 py-1 rounded-full">
                                        Save {discountPercentage}%
                                    </span>
                                </>
                            )}

                        </div>

                        {/* Description */}
                        <p className="text-gray-600 leading-7 mt-7">
                            {product.description}
                        </p>

                        <div className="border-t border-gray-100 my-7" />

                        {/* Color Selection */}
                        <div>

                            <h3 className="font-semibold text-gray-800 mb-3">
                                Select Color:

                                <span className="text-violet-600 ml-2">
                                    {selectedColor}
                                </span>
                            </h3>

                            <div className="flex gap-3 flex-wrap">

                                {colors.map((color) => (
                                    <button
                                        key={color}
                                        onClick={() => setSelectedColor(color)}
                                        className={`px-5 py-2 rounded-lg border text-sm transition ${selectedColor === color
                                                ? "border-violet-600 bg-violet-50 text-violet-700"
                                                : "border-gray-200 hover:border-violet-400"
                                            }`}
                                    >
                                        {color}
                                    </button>
                                ))}

                            </div>

                        </div>

                        {/* Size Selection */}
                        <div className="mt-6">

                            <h3 className="font-semibold text-gray-800 mb-3">
                                Select Size:
                            </h3>

                            <div className="flex gap-3 flex-wrap">

                                {sizes.map((size) => (
                                    <button
                                        key={size}
                                        onClick={() => setSelectedSize(size)}
                                        className={`px-5 py-2 rounded-lg border text-sm transition ${selectedSize === size
                                                ? "border-violet-600 bg-violet-50 text-violet-700"
                                                : "border-gray-200 hover:border-violet-400"
                                            }`}
                                    >
                                        {size}
                                    </button>
                                ))}

                            </div>

                        </div>

                        {/* Stock */}
                        <div className="mt-6">

                            {product.stock > 0 ? (
                                <p className="text-green-600 text-sm font-medium flex items-center gap-2">
                                    <Check size={17} />
                                    In Stock ({product.stock} available)
                                </p>
                            ) : (
                                <p className="text-red-500 text-sm font-medium">
                                    Out of Stock
                                </p>
                            )}

                        </div>

                        {/* Quantity */}
                        <div className="mt-7">

                            <h3 className="font-semibold text-gray-800 mb-3">
                                Quantity
                            </h3>

                            <div className="flex items-center border border-gray-200 rounded-lg w-fit overflow-hidden">

                                <button
                                    onClick={() =>
                                        setQuantity((prev) =>
                                            Math.max(1, prev - 1)
                                        )
                                    }
                                    className="p-3 hover:bg-gray-100 disabled:opacity-40"
                                    disabled={quantity <= 1}
                                >
                                    <Minus size={17} />
                                </button>

                                <span className="px-5 font-semibold">
                                    {quantity}
                                </span>

                                <button
                                    onClick={() =>
                                        setQuantity((prev) =>
                                            Math.min(product.stock, prev + 1)
                                        )
                                    }
                                    className="p-3 hover:bg-gray-100 disabled:opacity-40"
                                    disabled={quantity >= product.stock}
                                >
                                    <Plus size={17} />
                                </button>

                            </div>

                        </div>

                        {/* Add to Cart and View Cart */}
                        <div className="flex flex-col sm:flex-row gap-4 mt-8">

                            <button
                                onClick={handleAddToCart}
                                disabled={product.stock === 0}
                                className="flex-1 flex items-center justify-center gap-3 bg-violet-600 hover:bg-violet-700 disabled:bg-gray-400 text-white font-semibold py-4 rounded-xl transition shadow-lg shadow-violet-200"
                            >
                                <ShoppingCart size={20} />
                                Add to Cart
                            </button>

                            <Link
                                to="/cart"
                                className="flex-1 flex items-center justify-center border-2 border-violet-600 text-violet-600 hover:bg-violet-50 font-semibold py-4 rounded-xl transition"
                            >
                                View Cart
                            </Link>

                        </div>

                        {/* Compare Button */}
                        <button
                            onClick={handleCompare}
                            className={`w-full mt-4 flex items-center justify-center gap-3 border-2 font-semibold py-4 rounded-xl transition ${isCompared
                                    ? "border-violet-600 bg-violet-50 text-violet-700"
                                    : "border-gray-200 text-gray-700 hover:border-violet-500 hover:text-violet-600"
                                }`}
                        >
                            <GitCompareArrows size={20} />

                            {isCompared
                                ? "Remove from Compare"
                                : "Add to Compare"}
                        </button>

                        {/* Delivery Information */}
                        <div className="border-t border-gray-100 mt-9 pt-7 space-y-5">

                            <div className="flex items-center gap-4">
                                <Truck className="text-violet-600" size={23} />

                                <div>
                                    <h4 className="font-semibold text-gray-800">
                                        Free Delivery
                                    </h4>

                                    <p className="text-sm text-gray-500">
                                        On eligible orders.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <ShieldCheck className="text-violet-600" size={23} />

                                <div>
                                    <h4 className="font-semibold text-gray-800">
                                        Secure Payment
                                    </h4>

                                    <p className="text-sm text-gray-500">
                                        Safe and secure checkout.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <RotateCcw className="text-violet-600" size={23} />

                                <div>
                                    <h4 className="font-semibold text-gray-800">
                                        Easy Returns
                                    </h4>

                                    <p className="text-sm text-gray-500">
                                        Return policy applies.
                                    </p>
                                </div>
                            </div>

                        </div>

                    </div>

                </div>

                {/* ===================================== */}
                {/* CUSTOMER REVIEWS */}
                {/* ===================================== */}

                <section className="bg-white rounded-3xl shadow-sm p-6 md:p-10 mt-10">

                    <div className="border-b border-gray-100 pb-6">

                        <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
                            Customer Reviews
                        </h2>

                        <p className="text-gray-500 mt-2">
                            See what customers think about this product.
                        </p>

                        <div className="flex items-center gap-3 mt-4">

                            {renderStars(
                                Math.round(Number(product.ratings || 0))
                            )}

                            <span className="font-bold text-gray-800">
                                {Number(product.ratings || 0).toFixed(1)} / 5
                            </span>

                            <span className="text-sm text-gray-400">
                                ({product.numReviews || 0} reviews)
                            </span>

                        </div>

                    </div>

                    {/* Write Review */}
                    <div className="py-7 border-b border-gray-100">

                        <h3 className="text-xl font-bold text-gray-800 mb-4">
                            Write a Review
                        </h3>

                        {!user ? (
                            <p className="text-gray-600">
                                Please{" "}
                                <Link
                                    to="/login"
                                    className="text-violet-600 font-semibold hover:underline"
                                >
                                    login
                                </Link>{" "}
                                to write a review.
                            </p>
                        ) : (
                            <form
                                onSubmit={handleSubmitReview}
                                className="space-y-4"
                            >

                                <div>
                                    <p className="text-sm font-medium text-gray-700 mb-2">
                                        Your Rating
                                    </p>

                                    {renderStars(
                                        reviewRating,
                                        true,
                                        setReviewRating
                                    )}
                                </div>

                                <div>

                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Your Review
                                    </label>

                                    <textarea
                                        value={reviewComment}
                                        onChange={(e) =>
                                            setReviewComment(e.target.value)
                                        }
                                        placeholder="Share your experience with this product..."
                                        rows={4}
                                        maxLength={1000}
                                        required
                                        className="w-full border border-gray-200 rounded-xl p-4 outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                                    />

                                    <p className="text-xs text-gray-400 text-right mt-1">
                                        {reviewComment.length}/1000
                                    </p>

                                </div>

                                <button
                                    type="submit"
                                    disabled={submittingReview}
                                    className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-xl font-semibold transition"
                                >
                                    <Send size={17} />

                                    {submittingReview
                                        ? "Submitting..."
                                        : "Submit Review"}
                                </button>

                            </form>
                        )}

                    </div>

                    {/* All Reviews */}
                    <div className="pt-7">

                        <h3 className="text-xl font-bold text-gray-800 mb-6">
                            All Reviews ({reviews.length})
                        </h3>

                        {reviewsLoading ? (
                            <p className="text-gray-500">
                                Loading reviews...
                            </p>
                        ) : reviews.length === 0 ? (
                            <div className="text-center py-10 bg-gray-50 rounded-2xl">

                                <Star
                                    size={35}
                                    className="mx-auto text-gray-300 mb-3"
                                />

                                <p className="text-gray-600 font-medium">
                                    No reviews yet.
                                </p>

                                <p className="text-sm text-gray-400 mt-1">
                                    Be the first to review this product!
                                </p>

                            </div>
                        ) : (
                            <div className="space-y-5">

                                {reviews.map((review) => {
                                    const isOwner =
                                        user &&
                                        String(review.user?._id) ===
                                        String(user._id);

                                    return (
                                        <div
                                            key={review._id}
                                            className="border border-gray-100 rounded-2xl p-5"
                                        >

                                            {editingReviewId === review._id ? (

                                                <div className="space-y-4">

                                                    <div className="flex justify-between items-center">

                                                        <h4 className="font-semibold text-gray-800">
                                                            Edit Your Review
                                                        </h4>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setEditingReviewId(null)
                                                            }
                                                            className="text-gray-400 hover:text-red-500"
                                                        >
                                                            <X size={20} />
                                                        </button>

                                                    </div>

                                                    {renderStars(
                                                        editRating,
                                                        true,
                                                        setEditRating
                                                    )}

                                                    <textarea
                                                        value={editComment}
                                                        onChange={(e) =>
                                                            setEditComment(e.target.value)
                                                        }
                                                        rows={3}
                                                        maxLength={1000}
                                                        className="w-full border border-gray-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                                                    />

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleUpdateReview(review._id)
                                                        }
                                                        disabled={updatingReview}
                                                        className="bg-violet-600 hover:bg-violet-700 disabled:bg-gray-400 text-white px-5 py-2 rounded-lg font-medium"
                                                    >
                                                        {updatingReview
                                                            ? "Updating..."
                                                            : "Save Changes"}
                                                    </button>

                                                </div>

                                            ) : (

                                                <>
                                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

                                                        <div>

                                                            <h4 className="font-semibold text-gray-800">
                                                                {review.user?.name || "Customer"}
                                                            </h4>

                                                            <p className="text-xs text-gray-400 mt-1">
                                                                {new Date(
                                                                    review.createdAt
                                                                ).toLocaleDateString("en-IN")}
                                                            </p>

                                                        </div>

                                                        {isOwner && (
                                                            <div className="flex gap-3">

                                                                <button
                                                                    onClick={() =>
                                                                        handleEditClick(review)
                                                                    }
                                                                    className="inline-flex items-center gap-1 text-sm text-violet-600 hover:text-violet-800"
                                                                >
                                                                    <Pencil size={15} />
                                                                    Edit
                                                                </button>

                                                                <button
                                                                    onClick={() =>
                                                                        handleDeleteReview(review._id)
                                                                    }
                                                                    className="inline-flex items-center gap-1 text-sm text-red-500 hover:text-red-700"
                                                                >
                                                                    <Trash2 size={15} />
                                                                    Delete
                                                                </button>

                                                            </div>
                                                        )}

                                                    </div>

                                                    <div className="mt-3">
                                                        {renderStars(review.rating)}
                                                    </div>

                                                    <p className="text-gray-600 leading-7 mt-3 whitespace-pre-wrap">
                                                        {review.comment}
                                                    </p>

                                                </>
                                            )}

                                        </div>
                                    );
                                })}

                            </div>
                        )}

                    </div>

                </section>

                {/* ===================================== */}
                {/* YOU MAY ALSO LIKE */}
                {/* ===================================== */}

                {relatedProducts.length > 0 && (
                    <section className="mt-12">

                        <div className="mb-7">

                            <p className="text-violet-600 font-semibold uppercase tracking-wider text-sm">
                                More to Explore
                            </p>

                            <h2 className="text-3xl font-bold text-gray-900 mt-2">
                                You May Also Like
                            </h2>

                            <p className="text-gray-500 mt-2">
                                Discover more products from {product.category}.
                            </p>

                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">

                            {relatedProducts.map((item) => {

                                const itemPrice =
                                    item.discountPrice != null &&
                                        item.discountPrice < item.price
                                        ? item.discountPrice
                                        : item.price;

                                return (
                                    <Link
                                        to={`/products/${item._id}`}
                                        key={item._id}
                                        className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition duration-300 group"
                                    >

                                        <div className="h-56 bg-gray-100 overflow-hidden">

                                            {item.images?.[0] ? (
                                                <img
                                                    src={item.images[0]}
                                                    alt={item.productName}
                                                    className="w-full h-full object-contain p-5 group-hover:scale-105 transition duration-300"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                                    No image
                                                </div>
                                            )}

                                        </div>

                                        <div className="p-5">

                                            <p className="text-xs text-violet-600 font-semibold uppercase">
                                                {item.brand}
                                            </p>

                                            <h3 className="font-bold text-gray-800 mt-2 line-clamp-2">
                                                {item.productName}
                                            </h3>

                                            <div className="flex items-center gap-2 mt-4">

                                                <span className="text-lg font-bold text-violet-700">
                                                    ₹{Number(itemPrice).toLocaleString("en-IN")}
                                                </span>

                                                {itemPrice < item.price && (
                                                    <span className="text-sm text-gray-400 line-through">
                                                        ₹{Number(item.price).toLocaleString("en-IN")}
                                                    </span>
                                                )}

                                            </div>

                                            <div className="mt-4 text-violet-600 font-semibold text-sm">
                                                View Product →
                                            </div>

                                        </div>

                                    </Link>
                                );
                            })}

                        </div>

                    </section>
                )}

            </div>

        </div>
    );
};

export default ProductDetails;