import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
    ShoppingCart,
    Search,
    Star,
    Heart,
    SlidersHorizontal,
    GitCompareArrows,
    PackageSearch,
} from "lucide-react";

import toast from "react-hot-toast";
import API_URL from "../config/api";

const Products = () => {

    // Products state
    const [products, setProducts] = useState([]);



    // Loading and error states
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // URL search parameters
    const [searchParams, setSearchParams] = useSearchParams();

    // Search, category and wishlist states
    const [search, setSearch] = useState(
        searchParams.get("search") || ""
    );

    const [category, setCategory] = useState(
        searchParams.get("category") || "All"
    );

    const [wishlist, setWishlist] = useState([]);

    // Compare products state
    const [compareProducts, setCompareProducts] = useState(() => {
        try {
            return JSON.parse(
                localStorage.getItem("cartviaCompareProducts") || "[]"
            );
        } catch {
            return [];
        }
    });

    // Sync search and category with URL
    useEffect(() => {

        setSearch(searchParams.get("search") || "");
        setCategory(searchParams.get("category") || "All");

    }, [searchParams]);

    // Fetch products from backend
    const fetchProducts = async () => {

        try {

            setLoading(true);
            setError("");

            const res = await fetch(`${API_URL}/products`);

            const data = await res.json();

            console.log("Products Response:", data);

            if (!res.ok) {

                throw new Error(
                    data.message || "Failed to fetch products"
                );

            }

            if (data.success) {

                setProducts(data.products || []);

            } else {

                setError(
                    data.message || "Unable to load products"
                );

            }

        } catch (error) {

            console.error("Fetch Products Error:", error);

            setError(
                error.message || "Something went wrong"
            );

        } finally {

            setLoading(false);

        }

    };

    // Fetch products when page loads
    useEffect(() => {

        fetchProducts();

    }, []);

    // Fetch saved Wishlist
    useEffect(() => {

        const fetchWishlist = async () => {

            try {

                const res = await fetch(`${API_URL}/wishlist`, {
                    credentials: "include",
                });

                const data = await res.json();

                if (res.ok && data.success) {

                    const savedProducts =
                        data.wishlist?.products || [];

                    setWishlist(
                        savedProducts.map(
                            (item) => item._id || item
                        )
                    );

                }

            } catch (error) {

                console.error("Wishlist Fetch Error:", error);

            }

        };

        fetchWishlist();

    }, []);

    // Get categories dynamically
    const categories = [
        "All",
        ...new Set(
            products
                .map((product) => product.category)
                .filter(Boolean)
        )
    ];

    // Handle category selection
    const handleCategoryChange = (item) => {

        const updatedParams = new URLSearchParams(searchParams);

        if (item === "All") {

            updatedParams.delete("category");

        } else {

            updatedParams.set("category", item);

        }

        setSearchParams(updatedParams);

    };

    // Handle search
    const handleSearchChange = (value) => {

        const updatedParams = new URLSearchParams(searchParams);

        if (value.trim()) {

            updatedParams.set("search", value);

        } else {

            updatedParams.delete("search");

        }

        setSearchParams(updatedParams);

    };

    // Search and category filtering
    const filteredProducts = products.filter((product) => {

        const searchValue = search.trim().toLowerCase();

        const matchesSearch =
            product.productName?.toLowerCase().includes(searchValue) ||
            product.brand?.toLowerCase().includes(searchValue) ||
            product.category?.toLowerCase().includes(searchValue);

        const matchesCategory =
            category === "All" ||
            product.category?.trim().toLowerCase() ===
            category.trim().toLowerCase();

        return matchesSearch && matchesCategory;

    });

    // Add / Remove Wishlist
    const toggleWishlist = async (productId) => {

        const isFavorite = wishlist.includes(productId);

        try {

            const res = await fetch(
                isFavorite
                    ? `${API_URL}/wishlist/${productId}`
                    : `${API_URL}/wishlist`,
                {
                    method: isFavorite ? "DELETE" : "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    credentials: "include",

                    ...(isFavorite
                        ? {}
                        : {
                            body: JSON.stringify({
                                productId,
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

            setWishlist((previous) =>

                isFavorite
                    ? previous.filter((id) => id !== productId)
                    : [...previous, productId]

            );

            window.dispatchEvent(new Event("wishlistUpdated"));

            toast.success(
                isFavorite
                    ? "Removed from wishlist"
                    : "Added to wishlist"
            );

        } catch (error) {

            console.error("Wishlist Error:", error);

            toast.error(error.message);

        }

    };

    // Add / Remove Compare Products
    const toggleCompare = (product) => {

        const isSelected = compareProducts.some(
            (item) => item._id === product._id
        );

        let updatedProducts;

        if (isSelected) {

            updatedProducts = compareProducts.filter(
                (item) => item._id !== product._id
            );

            toast.success("Removed from comparison");

        } else {

            if (compareProducts.length >= 3) {

                toast.error("You can compare only 3 products");

                return;

            }

            updatedProducts = [...compareProducts, product];

            toast.success("Added to comparison");

        }

        setCompareProducts(updatedProducts);

        localStorage.setItem(
            "cartviaCompareProducts",
            JSON.stringify(updatedProducts)
        );

        window.dispatchEvent(new Event("compareUpdated"));

    };






    // Add to cart
    const handleAddToCart = async (product) => {

        if (product.stock === 0) {

            toast.error("Sorry! This product is out of stock.");

            return;

        }

        try {

            const price =
                product.discountPrice != null &&
                    product.discountPrice < product.price
                    ? product.discountPrice
                    : product.price;

            const res = await fetch(`${API_URL}/add-to-cart`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                },

                credentials: "include",

                body: JSON.stringify({
                    id: product._id,
                    price: price,
                }),

            });

            const data = await res.json();

            if (!res.ok || !data.success) {

                throw new Error(
                    data.message || "Failed to add product"
                );

            }

            // Update Navbar cart count
            window.dispatchEvent(new Event("cartUpdated"));

            toast.success(
                `${product.productName} added to cart!`
            );

        } catch (error) {

            console.error("Add to cart error:", error);

            toast.error(error.message);

        }

    };

    return (

        <div className="min-h-screen bg-[#F8F7FC] px-5 py-10 md:px-12">

            {/* Page Heading */}
            <div className="max-w-7xl mx-auto mb-10">

                <p className="text-violet-700 font-semibold uppercase tracking-widest text-sm">
                    Explore CARTVIA
                </p>

                <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mt-3">
                    Discover Our{" "}
                    <span className="text-violet-700">
                        Products.
                    </span>
                </h1>

                <p className="text-gray-500 mt-3 text-lg">
                    Find your favourites. Shop your style. Love every purchase.
                </p>

            </div>

            {/* Search and Filters */}
            <div className="max-w-7xl mx-auto mb-10">

                <div className="flex flex-col lg:flex-row gap-5 justify-between">

                    {/* Search */}
                    <div className="flex items-center bg-white border border-gray-200 rounded-xl px-4 py-3 lg:w-96 focus-within:ring-2 focus-within:ring-violet-500">

                        <Search
                            size={20}
                            className="text-gray-400"
                        />

                        <input
                            type="text"
                            placeholder="Search products or brands..."
                            value={search}
                            onChange={(e) => {

                                const value = e.target.value;

                                setSearch(value);
                                handleSearchChange(value);

                            }}
                            className="w-full outline-none bg-transparent px-3 text-gray-700"
                        />

                    </div>

                    {/* Categories */}
                    <div className="flex flex-wrap gap-2 items-center">

                        <SlidersHorizontal
                            size={19}
                            className="text-violet-700 mr-1"
                        />

                        {categories.map((item) => (

                            <button
                                key={item}
                                onClick={() => handleCategoryChange(item)}
                                className={`px-5 py-2.5 rounded-xl font-semibold transition ${category.toLowerCase() === item.toLowerCase()
                                    ? "bg-violet-700 text-white shadow-lg shadow-violet-200"
                                    : "bg-white text-gray-600 hover:bg-violet-100"
                                    }`}
                            >

                                {item}

                            </button>

                        ))}

                    </div>

                </div>

            </div>

            {/* Product Count */}
            <div className="max-w-7xl mx-auto mb-6 flex justify-between items-center">

                <p className="text-gray-600 font-medium">

                    Showing{" "}

                    <span className="text-violet-700 font-bold">
                        {loading ? "..." : filteredProducts.length}
                    </span>{" "}

                    products

                </p>

            </div>



            {/* Compare Now Button */}
            {compareProducts.length > 0 && (
                <div className="max-w-7xl mx-auto mb-8 flex justify-end">

                    <button
                        onClick={() => window.location.href = "/compare"}
                        className="flex items-center gap-3 bg-violet-700 text-white px-6 py-3 rounded-xl font-semibold hover:bg-violet-800 transition shadow-lg"
                    >
                        <GitCompareArrows size={20} />

                        Compare Now ({compareProducts.length}/3)
                    </button>

                </div>
            )}




            {/* Product Grid */}
            <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-7">

                {loading ? (

                    // Loading State
                    <div className="col-span-full text-center py-20">

                        <div className="w-12 h-12 border-4 border-violet-200 border-t-violet-700 rounded-full animate-spin mx-auto mb-4"></div>

                        <p className="text-violet-700 font-semibold">
                            Loading products...
                        </p>

                    </div>

                ) : error ? (

                    // Error State
                    <div className="col-span-full text-center py-20 bg-white rounded-2xl">

                        <p className="text-red-500 font-semibold text-lg">
                            {error}
                        </p>

                        <button
                            onClick={fetchProducts}
                            className="mt-5 bg-violet-700 text-white px-6 py-3 rounded-xl hover:bg-violet-800 transition"
                        >
                            Try Again
                        </button>

                    </div>

                ) : filteredProducts.length > 0 ? (

                    // Display Products
                    filteredProducts.map((product) => (

                        <div
                            key={product._id}
                            className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition duration-300 group"
                        >

                            {/* Product Image */}
                            <div className="relative h-64 bg-gray-100 overflow-hidden">

                                <Link to={`/products/${product._id}`}>

                                    <img
                                        src={product.images?.[0]}
                                        alt={product.productName}
                                        className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
                                    />

                                </Link>

                                {/* Featured Badge */}
                                {product.isFeatured && (

                                    <span className="absolute top-4 left-4 bg-violet-700 text-white text-xs font-bold px-3 py-1.5 rounded-full">
                                        FEATURED
                                    </span>

                                )}

                                {/* Wishlist */}
                                <button
                                    onClick={() => toggleWishlist(product._id)}
                                    className="absolute top-4 right-4 bg-white p-2.5 rounded-full shadow-md hover:scale-110 transition"
                                    aria-label="Toggle wishlist"
                                >

                                    <Heart
                                        size={19}
                                        className={
                                            wishlist.includes(product._id)
                                                ? "text-red-500 fill-red-500"
                                                : "text-gray-500"
                                        }
                                    />

                                </button>

                                {/* Stock Badge */}
                                {product.stock === 0 && (

                                    <span className="absolute bottom-4 left-4 bg-gray-900 text-white text-xs px-3 py-1.5 rounded-full">
                                        OUT OF STOCK
                                    </span>

                                )}

                            </div>

                            {/* Product Details */}
                            <div className="p-5">

                                <div className="flex justify-between items-center">

                                    <p className="text-sm text-violet-700 font-semibold">
                                        {product.brand}
                                    </p>

                                    <p className="text-xs text-gray-400">
                                        {product.category}
                                    </p>

                                </div>

                                {/* Product Name */}
                                <Link to={`/products/${product._id}`}>

                                    <h2 className="text-lg font-bold text-gray-900 mt-3 hover:text-violet-700 transition">
                                        {product.productName}
                                    </h2>

                                </Link>

                                {/* Description */}
                                <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                                    {product.description}
                                </p>

                                {/* Ratings */}
                                <div className="flex items-center gap-1 mt-3">

                                    <Star
                                        size={16}
                                        fill="currentColor"
                                        className="text-yellow-400"
                                    />

                                    <span className="text-sm font-semibold text-gray-700">
                                        {product.ratings || 0}
                                    </span>

                                    <span className="text-xs text-gray-400">
                                        ({product.numReviews || 0} reviews)
                                    </span>

                                </div>

                                {/* Price and Cart */}
                                <div className="flex items-center justify-between mt-5">

                                    <div>

                                        <p className="text-xl font-extrabold text-gray-900">

                                            ₹{(
                                                product.discountPrice != null &&
                                                    product.discountPrice < product.price
                                                    ? product.discountPrice
                                                    : product.price
                                            ).toLocaleString("en-IN")}

                                        </p>

                                        {product.discountPrice != null &&
                                            product.discountPrice < product.price && (

                                                <p className="text-sm text-gray-400 line-through">
                                                    ₹{product.price.toLocaleString("en-IN")}
                                                </p>

                                            )}

                                    </div>

                                    {/* Add to Cart */}
                                    <button
                                        onClick={() => handleAddToCart(product)}
                                        disabled={product.stock === 0}
                                        className="bg-violet-700 text-white p-3 rounded-xl hover:bg-violet-800 transition disabled:bg-gray-300 disabled:cursor-not-allowed"
                                        aria-label={`Add ${product.productName} to cart`}
                                    >

                                        <ShoppingCart size={20} />

                                    </button>

                                </div>



                                {/* Compare Button */}
                                <button
                                    onClick={() => toggleCompare(product)}
                                    className={`w-full flex items-center justify-center gap-2 mt-3 py-3 rounded-xl font-semibold border transition ${compareProducts.some((item) => item._id === product._id)
                                        ? "bg-violet-100 border-violet-600 text-violet-700"
                                        : "border-gray-200 text-gray-600 hover:border-violet-600 hover:text-violet-700"
                                        }`}
                                >
                                    <GitCompareArrows size={18} />

                                    {compareProducts.some((item) => item._id === product._id)
                                        ? "Added to Compare"
                                        : "Compare"}
                                </button>


                                {/* View Details Button */}
                                <Link
                                    to={`/products/${product._id}`}
                                    className="block w-full text-center mt-4 border border-violet-600 text-violet-700 py-3 rounded-xl font-semibold hover:bg-violet-700 hover:text-white transition"
                                >
                                    View Details
                                </Link>

                            </div>

                        </div>

                    ))

                ) : (

                    // No Products Found
                    <div className="col-span-full text-center py-20 bg-white rounded-2xl">

                        <PackageSearch
                            size={55}
                            className="mx-auto text-violet-300 mb-4"
                        />

                        <h2 className="text-2xl font-bold text-gray-800">
                            No Products Found
                        </h2>

                        <p className="text-gray-500 mt-2">
                            Try another search or category.
                        </p>

                    </div>

                )}

            </div>

        </div>

    );

};

export default Products;