import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

import {
    GitCompareArrows,
    Trash2,
    ShoppingCart,
    Trash,
} from "lucide-react";

import toast from "react-hot-toast";
import API_URL from "../config/api";

const Compare = () => {

    const [products, setProducts] = useState([]);

    // =====================================
    // LOAD COMPARED PRODUCTS
    // =====================================

    useEffect(() => {

        try {

            const savedProducts = JSON.parse(
                localStorage.getItem("cartviaCompareProducts") || "[]"
            );

            setProducts(
                Array.isArray(savedProducts) ? savedProducts : []
            );

        } catch (error) {

            console.error("Compare Products Error:", error);
            setProducts([]);

        }

    }, []);

    // =====================================
    // REMOVE SINGLE PRODUCT
    // =====================================

    const removeProduct = (id) => {

        const updatedProducts = products.filter(
            (product) => product._id !== id
        );

        setProducts(updatedProducts);

        localStorage.setItem(
            "cartviaCompareProducts",
            JSON.stringify(updatedProducts)
        );

        window.dispatchEvent(new Event("compareUpdated"));

        toast.success("Product removed from comparison");

    };

    // =====================================
    // CLEAR ALL PRODUCTS
    // =====================================

    const clearAllProducts = () => {

        setProducts([]);

        localStorage.removeItem("cartviaCompareProducts");

        window.dispatchEvent(new Event("compareUpdated"));

        toast.success("All comparison products cleared");

    };

    // =====================================
    // ADD TO CART
    // =====================================

    const handleAddToCart = async (product) => {

        try {

            const res = await fetch(`${API_URL}/add-to-cart`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                },

                credentials: "include",

                body: JSON.stringify({
                    id: product._id,
                }),

            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(data.message || "Failed to add product");
            }

            window.dispatchEvent(new Event("cartUpdated"));

            toast.success("Added to cart!");

        } catch (error) {

            toast.error(error.message);

        }

    };

    // =====================================
    // EMPTY COMPARISON PAGE
    // =====================================

    if (products.length === 0) {

        return (

            <div className="min-h-screen bg-[#F8F7FC] flex flex-col items-center justify-center px-5">

                <GitCompareArrows
                    size={65}
                    className="text-violet-300 mb-5"
                />

                <h1 className="text-3xl font-bold text-gray-900">
                    No Products to Compare
                </h1>

                <p className="text-gray-500 mt-3 text-center">
                    Select products to compare their features.
                </p>

                <Link
                    to="/products"
                    className="mt-6 bg-violet-700 text-white px-7 py-3 rounded-xl font-semibold hover:bg-violet-800"
                >
                    Explore Products
                </Link>

            </div>

        );

    }

    // =====================================
    // NORMAL COMPARISON FIELDS
    // =====================================

    const comparisonFields = [
        { label: "Brand", key: "brand" },
        { label: "Category", key: "category" },
        { label: "Price", key: "price" },
        { label: "Discount Price", key: "discountPrice" },
        { label: "Rating", key: "ratings" },
        { label: "Reviews", key: "numReviews" },
        { label: "Stock", key: "stock" },
        { label: "Description", key: "description" },
        { label: "Available Sizes", key: "sizes" },
        { label: "Available Colors", key: "colors" },
    ];

    // =====================================
    // GET PRODUCT SPECIFICATIONS
    // =====================================

    const getSpecifications = (product) => {

        const specifications = product.specifications;

        if (!specifications) {
            return {};
        }

        if (specifications instanceof Map) {
            return Object.fromEntries(specifications);
        }

        return specifications;

    };

    // =====================================
    // GET ALL UNIQUE SPECIFICATION KEYS
    // =====================================

    const specificationKeys = [
        ...new Set(
            products.flatMap((product) =>
                Object.keys(getSpecifications(product))
            )
        ),
    ];

    // =====================================
    // FORMAT SPECIFICATION VALUES
    // =====================================

    const formatValue = (value) => {

        if (Array.isArray(value)) {
            return value.length > 0 ? value.join(", ") : "—";
        }

        if (value === null || value === undefined || value === "") {
            return "—";
        }

        return String(value);

    };

    // =====================================
    // MAIN UI
    // =====================================

    return (

        <div className="min-h-screen bg-[#F8F7FC] px-5 py-12 md:px-12">

            <div className="max-w-7xl mx-auto">

                {/* PAGE HEADER */}

                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">

                    <div>

                        <p className="text-violet-700 font-semibold uppercase tracking-widest text-sm">
                            CARTVIA
                        </p>

                        <h1 className="text-4xl font-extrabold text-gray-900 mt-3">
                            Compare Products
                        </h1>

                        <p className="text-gray-500 mt-3">
                            Compare your favourite products and choose the best one.
                        </p>

                        <p className="text-sm font-medium text-violet-700 mt-3">
                            {products.length} of 3 products selected
                        </p>

                    </div>

                    {/* CLEAR ALL BUTTON */}

                    <button
                        onClick={clearAllProducts}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-5 py-3 font-semibold text-red-600 transition hover:bg-red-50 hover:border-red-300"
                    >
                        <Trash size={17} />
                        Clear All
                    </button>

                </div>

                {/* COMPARISON TABLE */}

                <div className="overflow-x-auto bg-white rounded-2xl shadow-sm mt-10">

                    <table className="w-full min-w-[750px] border-collapse">

                        <thead>

                            <tr>

                                <th className="p-5 text-left bg-violet-50">
                                    Product Features
                                </th>

                                {products.map((product) => (

                                    <th
                                        key={product._id}
                                        className="p-5 text-center border-l"
                                    >

                                        <img
                                            src={product.images?.[0]}
                                            alt={product.productName}
                                            className="w-28 h-28 object-cover rounded-xl mx-auto"
                                        />

                                        <h3 className="font-bold text-gray-900 mt-3">
                                            {product.productName}
                                        </h3>

                                        <button
                                            onClick={() => removeProduct(product._id)}
                                            className="text-red-500 text-sm mt-3 flex items-center gap-1 mx-auto hover:text-red-700"
                                        >
                                            <Trash2 size={15} />
                                            Remove
                                        </button>

                                    </th>

                                ))}

                            </tr>

                        </thead>

                        <tbody>

                            {/* GENERAL PRODUCT INFORMATION */}

                            {comparisonFields.map((field) => (

                                <tr
                                    key={field.key}
                                    className="border-t hover:bg-violet-50/40"
                                >

                                    <td className="p-5 font-semibold text-gray-700 bg-violet-50">
                                        {field.label}
                                    </td>

                                    {products.map((product) => (

                                        <td
                                            key={product._id}
                                            className="p-5 text-center text-gray-600 border-l"
                                        >

                                            {field.key === "price" ||
                                                field.key === "discountPrice"
                                                ? product[field.key] != null
                                                    ? `₹${Number(product[field.key]).toLocaleString("en-IN")}`
                                                    : "—"

                                                : field.key === "ratings"
                                                    ? `${product[field.key] || 0} ⭐`

                                                    : field.key === "stock"
                                                        ? product.stock > 0
                                                            ? "In Stock"
                                                            : "Out of Stock"

                                                        : formatValue(product[field.key])}

                                        </td>

                                    ))}

                                </tr>

                            ))}

                            {/* CUSTOM SPECIFICATIONS HEADING */}

                            {specificationKeys.length > 0 && (

                                <tr>

                                    <td
                                        colSpan={products.length + 1}
                                        className="p-5 bg-violet-100 text-violet-800 font-bold text-lg"
                                    >
                                        Custom Product Specifications
                                    </td>

                                </tr>

                            )}

                            {/* DYNAMIC SPECIFICATION ROWS */}

                            {specificationKeys.map((key) => (

                                <tr
                                    key={key}
                                    className="border-t hover:bg-violet-50/40"
                                >

                                    <td className="p-5 font-semibold text-gray-700 bg-violet-50 capitalize">
                                        {key.replace(/([A-Z])/g, " $1")}
                                    </td>

                                    {products.map((product) => (

                                        <td
                                            key={product._id}
                                            className="p-5 text-center text-gray-600 border-l"
                                        >

                                            {formatValue(
                                                getSpecifications(product)[key]
                                            )}

                                        </td>

                                    ))}

                                </tr>

                            ))}

                            {/* ADD TO CART */}

                            <tr className="border-t">

                                <td className="p-5 font-semibold bg-violet-50">
                                    Action
                                </td>

                                {products.map((product) => (

                                    <td
                                        key={product._id}
                                        className="p-5 text-center border-l"
                                    >

                                        <button
                                            onClick={() => handleAddToCart(product)}
                                            disabled={product.stock === 0}
                                            className="bg-violet-700 text-white px-5 py-3 rounded-xl flex items-center gap-2 mx-auto hover:bg-violet-800 disabled:bg-gray-300"
                                        >
                                            <ShoppingCart size={17} />
                                            Add to Cart
                                        </button>

                                    </td>

                                ))}

                            </tr>

                        </tbody>

                    </table>

                </div>

                {/* CONTINUE SHOPPING */}

                <div className="flex justify-between mt-8">

                    <Link
                        to="/products"
                        className="text-violet-700 font-semibold hover:underline"
                    >
                        ← Continue Shopping
                    </Link>

                </div>

            </div>

        </div>

    );

};

export default Compare;