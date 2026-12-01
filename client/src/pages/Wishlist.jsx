import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import {
    Heart,
    ShoppingCart,
    Trash2,
    ArrowLeft,
    HeartOff,
    Loader2,
} from "lucide-react";

import toast from "react-hot-toast";
import API_URL from "../config/api";

const Wishlist = () => {

    const navigate = useNavigate();

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [addingProduct, setAddingProduct] = useState(null);
    const [removingProduct, setRemovingProduct] = useState(null);


    // Fetch Wishlist
    const fetchWishlist = async () => {

        try {

            setLoading(true);

            const { data } = await axios.get(
                `${API_URL}/wishlist`,
                { withCredentials: true }
            );

            if (data.success) {
                setProducts(data.wishlist?.products || []);
            }

        } catch (error) {

            console.error("Wishlist error:", error);

            toast.error(
                error.response?.data?.message ||
                "Failed to load wishlist"
            );

        } finally {

            setLoading(false);

        }

    };


    // Load Wishlist
    useEffect(() => {

        fetchWishlist();

    }, []);


    // Remove Product
    const handleRemove = async (productId) => {

        try {

            setRemovingProduct(productId);

            const { data } = await axios.delete(
                `${API_URL}/wishlist/${productId}`,
                { withCredentials: true }
            );

            if (data.success) {

                // Update Wishlist immediately
                setProducts((prev) =>
                    prev.filter(
                        (product) => product._id !== productId
                    )
                );

                // Update Navbar Wishlist Count
                window.dispatchEvent(
                    new Event("wishlistUpdated")
                );

                toast.success("Removed from wishlist");

            }

        } catch (error) {

            console.error("Remove wishlist error:", error);

            toast.error(
                error.response?.data?.message ||
                "Unable to remove product"
            );

        } finally {

            setRemovingProduct(null);

        }

    };


    // Add Product to Cart and Navigate
    const handleAddToCart = async (productId) => {

        try {

            setAddingProduct(productId);

            const { data } = await axios.post(
                `${API_URL}/cart`,
                {
                    productId,
                    quantity: 1,
                },
                { withCredentials: true }
            );

            if (data.success) {

                // Update Navbar Cart Count
                window.dispatchEvent(
                    new Event("cartUpdated")
                );

                toast.success("Product added to cart!");

                // Navigate to Cart page
                navigate("/cart");

            }

        } catch (error) {

            console.error("Add to cart error:", error);

            toast.error(
                error.response?.data?.message ||
                "Unable to add product to cart"
            );

        } finally {

            setAddingProduct(null);

        }

    };


    // Loading
    if (loading) {

        return (

            <div className="min-h-screen flex items-center justify-center">

                <Loader2 className="w-10 h-10 text-violet-600 animate-spin" />

            </div>

        );

    }


    return (

        <div className="min-h-screen bg-gray-50 py-10 px-4">

            <div className="max-w-7xl mx-auto">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10">

                    <div>

                        <div className="flex items-center gap-3 mb-2">

                            <div className="bg-violet-100 p-3 rounded-xl">

                                <Heart className="text-violet-600 w-7 h-7 fill-violet-600" />

                            </div>

                            <h1 className="text-3xl font-bold text-gray-900">
                                My Wishlist
                            </h1>

                        </div>

                        <p className="text-gray-500">
                            Your favourite products, all in one place.
                        </p>

                    </div>

                    <div className="bg-white border rounded-xl px-5 py-3 shadow-sm">

                        <span className="text-violet-600 font-bold text-xl">
                            {products.length}
                        </span>

                        <span className="text-gray-500 ml-2">
                            Saved Products
                        </span>

                    </div>

                </div>


                {/* Empty Wishlist */}
                {products.length === 0 ? (

                    <div className="bg-white rounded-2xl shadow-sm border p-10 sm:p-16 text-center">

                        <div className="w-24 h-24 bg-violet-100 rounded-full flex items-center justify-center mx-auto mb-6">

                            <HeartOff className="w-12 h-12 text-violet-500" />

                        </div>

                        <h2 className="text-2xl font-bold text-gray-900 mb-3">
                            Your Wishlist is Empty
                        </h2>

                        <p className="text-gray-500 max-w-md mx-auto mb-8">
                            You haven't saved any products yet.
                            Explore our collection and add your favourites!
                        </p>

                        <Link
                            to="/products"
                            className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-7 py-3 rounded-xl font-semibold transition"
                        >

                            <ShoppingCart size={19} />
                            Explore Products

                        </Link>

                    </div>

                ) : (

                    <>

                        {/* Products Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">

                            {products.map((product) => {

                                const productPrice =
                                    product.discountPrice != null &&
                                        product.discountPrice < product.price
                                        ? product.discountPrice
                                        : product.price;

                                const hasDiscount =
                                    productPrice < product.price;

                                return (

                                    <div
                                        key={product._id}
                                        className="bg-white rounded-2xl border shadow-sm hover:shadow-lg transition overflow-hidden group"
                                    >

                                        {/* Image */}
                                        <div className="relative h-64 bg-gray-100 overflow-hidden">

                                            <Link to={`/products/${product._id}`}>

                                                <img
                                                    src={
                                                        product.images?.[0] ||
                                                        "https://placehold.co/400x400?text=No+Image"
                                                    }
                                                    alt={product.productName}
                                                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                                                />

                                            </Link>

                                            {/* Remove Button */}
                                            <button
                                                onClick={() => handleRemove(product._id)}
                                                disabled={
                                                    removingProduct === product._id ||
                                                    addingProduct === product._id
                                                }
                                                className="absolute top-3 right-3 bg-white p-2.5 rounded-full shadow hover:bg-red-50 text-red-500 transition disabled:opacity-50"
                                                title="Remove from wishlist"
                                            >

                                                {removingProduct === product._id ? (

                                                    <Loader2
                                                        size={18}
                                                        className="animate-spin"
                                                    />

                                                ) : (

                                                    <Trash2 size={18} />

                                                )}

                                            </button>

                                            {hasDiscount && (

                                                <span className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                                                    SALE
                                                </span>

                                            )}

                                        </div>


                                        {/* Product Details */}
                                        <div className="p-5">

                                            <h3 className="font-semibold text-gray-900 text-lg truncate mb-2">
                                                {product.productName}
                                            </h3>


                                            {/* Price */}
                                            <div className="flex items-center gap-2 mb-5">

                                                <span className="text-violet-700 font-bold text-xl">
                                                    ₹{Number(productPrice).toLocaleString("en-IN")}
                                                </span>

                                                {hasDiscount && (

                                                    <span className="text-gray-400 line-through text-sm">
                                                        ₹{Number(product.price).toLocaleString("en-IN")}
                                                    </span>

                                                )}

                                            </div>


                                            {/* Add to Cart */}
                                            <button
                                                onClick={() => handleAddToCart(product._id)}
                                                disabled={
                                                    addingProduct === product._id ||
                                                    removingProduct === product._id
                                                }
                                                className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:bg-violet-400 text-white py-3 rounded-xl font-semibold transition"
                                            >

                                                {addingProduct === product._id ? (

                                                    <Loader2
                                                        size={19}
                                                        className="animate-spin"
                                                    />

                                                ) : (

                                                    <ShoppingCart size={19} />

                                                )}

                                                {addingProduct === product._id
                                                    ? "Adding..."
                                                    : "Add to Cart"
                                                }

                                            </button>

                                        </div>

                                    </div>

                                );

                            })}

                        </div>


                        {/* Continue Shopping */}
                        <div className="mt-10">

                            <Link
                                to="/products"
                                className="inline-flex items-center gap-2 text-violet-600 hover:text-violet-800 font-semibold"
                            >

                                <ArrowLeft size={19} />
                                Continue Shopping

                            </Link>

                        </div>

                    </>

                )}

            </div>

        </div>

    );

};

export default Wishlist;