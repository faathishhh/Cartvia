import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
    ArrowLeft,
    Save,
    Plus,
    Trash2,
} from "lucide-react";

import toast from "react-hot-toast";
import API_URL from "../../config/api";

const AddProduct = () => {

    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);
    const [categoriesLoading, setCategoriesLoading] = useState(true);
    const [categories, setCategories] = useState([]);

    const [formData, setFormData] = useState({
        productName: "",
        description: "",
        price: "",
        discountPrice: "",
        category: "",
        brand: "",
        images: "",
        stock: "",
        sizes: "",
        colors: "",
        specifications: [],
        isFeatured: false,
        isActive: true,
    });

    // =====================================
    // FETCH CATEGORIES
    // =====================================

    const fetchCategories = async () => {

        try {

            setCategoriesLoading(true);

            const res = await fetch(`${API_URL}/categories`);
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Failed to fetch categories");
            }

            if (data.success) {

                const activeCategories = (data.categories || []).filter(
                    (category) => category.isActive !== false
                );

                setCategories(activeCategories);

            }

        } catch (error) {

            console.error("Category Fetch Error:", error);
            toast.error(error.message);

        } finally {

            setCategoriesLoading(false);

        }

    };

    useEffect(() => {
        fetchCategories();
    }, []);

    // =====================================
    // HANDLE INPUT CHANGES
    // =====================================

    const handleChange = (e) => {

        const { name, value, type, checked } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));

    };

    // =====================================
    // ADD SPECIFICATION
    // =====================================

    const addSpecification = () => {

        setFormData((prev) => ({
            ...prev,

            specifications: [
                ...prev.specifications,
                {
                    name: "",
                    value: "",
                },
            ],

        }));

    };

    // =====================================
    // UPDATE SPECIFICATION
    // =====================================

    const handleSpecificationChange = (index, field, value) => {

        setFormData((prev) => ({
            ...prev,

            specifications: prev.specifications.map(
                (specification, i) =>
                    i === index
                        ? {
                            ...specification,
                            [field]: value,
                        }
                        : specification
            ),

        }));

    };

    // =====================================
    // REMOVE SPECIFICATION
    // =====================================

    const removeSpecification = (index) => {

        setFormData((prev) => ({
            ...prev,

            specifications: prev.specifications.filter(
                (_, i) => i !== index
            ),

        }));

    };

    // =====================================
    // HANDLE FORM SUBMISSION
    // =====================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        try {

            setLoading(true);

            const productData = {

                productName: formData.productName,

                description: formData.description,

                price: Number(formData.price),

                discountPrice: formData.discountPrice
                    ? Number(formData.discountPrice)
                    : null,

                category: formData.category,

                brand: formData.brand,

                images: formData.images
                    .split("\n")
                    .map((url) => url.trim())
                    .filter(Boolean),

                stock: Number(formData.stock),

                sizes: formData.sizes
                    .split(",")
                    .map((size) => size.trim())
                    .filter(Boolean),

                colors: formData.colors
                    .split(",")
                    .map((color) => color.trim())
                    .filter(Boolean),

                // Convert specification array into an object
                specifications: Object.fromEntries(
                    formData.specifications
                        .filter(
                            (spec) =>
                                spec.name.trim() &&
                                spec.value.trim()
                        )
                        .map((spec) => [
                            spec.name.trim(),
                            spec.value.trim(),
                        ])
                ),

                isFeatured: formData.isFeatured,

                isActive: formData.isActive,

            };

            // Validate images

            if (productData.images.length === 0) {

                toast.error("Please add at least one image URL");
                return;

            }

            // Send product to backend

            const res = await fetch(`${API_URL}/products`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                },

                credentials: "include",

                body: JSON.stringify(productData),

            });

            const data = await res.json();

            if (!res.ok || !data.success) {

                throw new Error(data.message || "Failed to add product");

            }

            toast.success("Product added successfully!");

            navigate("/products");

        } catch (error) {

            toast.error(error.message);

            console.error("Add product error:", error);

        } finally {

            setLoading(false);

        }

    };

    // =====================================
    // UI
    // =====================================

    return (

        <div className="max-w-5xl mx-auto">

            {/* HEADER */}

            <div className="flex items-center gap-4 mb-8">

                <Link
                    to="/products"
                    className="p-2 rounded-lg hover:bg-violet-100 text-gray-600"
                >
                    <ArrowLeft size={22} />
                </Link>

                <div>

                    <h1 className="text-3xl font-bold text-gray-800">
                        Add Product
                    </h1>

                    <p className="text-gray-500 mt-1">
                        Add a new product to your CARTVIA store.
                    </p>

                </div>

            </div>

            {/* FORM */}

            <form
                onSubmit={handleSubmit}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8"
            >

                {/* BASIC INFORMATION */}

                <h2 className="text-xl font-semibold text-gray-800 mb-6">
                    Basic Information
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                    {/* Product Name */}

                    <div>

                        <label className="block text-sm font-medium mb-2">
                            Product Name *
                        </label>

                        <input
                            type="text"
                            name="productName"
                            value={formData.productName}
                            onChange={handleChange}
                            placeholder="Enter product name"
                            required
                            className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                        />

                    </div>

                    {/* Brand */}

                    <div>

                        <label className="block text-sm font-medium mb-2">
                            Brand *
                        </label>

                        <input
                            type="text"
                            name="brand"
                            value={formData.brand}
                            onChange={handleChange}
                            placeholder="Enter brand name"
                            required
                            className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                        />

                    </div>

                    {/* Category */}

                    <div>

                        <label className="block text-sm font-medium mb-2">
                            Category *
                        </label>

                        <select
                            name="category"
                            value={formData.category}
                            onChange={handleChange}
                            required
                            disabled={categoriesLoading || categories.length === 0}
                            className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500 disabled:bg-gray-100"
                        >

                            <option value="">

                                {categoriesLoading
                                    ? "Loading categories..."
                                    : categories.length === 0
                                        ? "No categories available"
                                        : "Select Category"}

                            </option>

                            {categories.map((category) => (

                                <option
                                    key={category._id}
                                    value={category.name}
                                >
                                    {category.name}
                                </option>

                            ))}

                        </select>

                        {!categoriesLoading && categories.length === 0 && (

                            <p className="mt-2 text-xs text-red-500">
                                Please add an active category first.
                            </p>

                        )}

                    </div>

                    {/* Stock */}

                    <div>

                        <label className="block text-sm font-medium mb-2">
                            Stock Quantity *
                        </label>

                        <input
                            type="number"
                            name="stock"
                            value={formData.stock}
                            onChange={handleChange}
                            placeholder="Enter stock quantity"
                            min="0"
                            required
                            className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                        />

                    </div>

                </div>

                {/* DESCRIPTION */}

                <div className="mt-5">

                    <label className="block text-sm font-medium mb-2">
                        Description *
                    </label>

                    <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        placeholder="Enter product description"
                        rows="4"
                        required
                        className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                    />

                </div>

                {/* PRICING */}

                <h2 className="text-xl font-semibold text-gray-800 mt-9 mb-6">
                    Pricing Information
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                    <div>

                        <label className="block text-sm font-medium mb-2">
                            Original Price (₹) *
                        </label>

                        <input
                            type="number"
                            name="price"
                            value={formData.price}
                            onChange={handleChange}
                            placeholder="Enter price"
                            min="0"
                            required
                            className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                        />

                    </div>

                    <div>

                        <label className="block text-sm font-medium mb-2">
                            Discount Price (₹)
                        </label>

                        <input
                            type="number"
                            name="discountPrice"
                            value={formData.discountPrice}
                            onChange={handleChange}
                            placeholder="Enter discount price"
                            min="0"
                            className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                        />

                    </div>

                </div>

                {/* PRODUCT IMAGES */}

                <h2 className="text-xl font-semibold text-gray-800 mt-9 mb-6">
                    Product Images
                </h2>

                <div>

                    <label className="block text-sm font-medium mb-2">
                        Image URLs *
                    </label>

                    <textarea
                        name="images"
                        value={formData.images}
                        onChange={handleChange}
                        placeholder="Enter image URLs, one per line"
                        rows="3"
                        required
                        className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                    />

                    <p className="text-xs text-gray-400 mt-2">
                        Add multiple image URLs, one URL per line.
                    </p>

                </div>

                {/* ADDITIONAL INFORMATION */}

                <h2 className="text-xl font-semibold text-gray-800 mt-9 mb-6">
                    Additional Information
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                    {/* Sizes */}

                    <div>

                        <label className="block text-sm font-medium mb-2">
                            Available Sizes
                        </label>

                        <input
                            type="text"
                            name="sizes"
                            value={formData.sizes}
                            onChange={handleChange}
                            placeholder="S, M, L, XL"
                            className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                        />

                    </div>

                    {/* Colors */}

                    <div>

                        <label className="block text-sm font-medium mb-2">
                            Available Colors
                        </label>

                        <input
                            type="text"
                            name="colors"
                            value={formData.colors}
                            onChange={handleChange}
                            placeholder="Black, White, Blue"
                            className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                        />

                    </div>

                </div>

                {/* PRODUCT SPECIFICATIONS */}

                <h2 className="text-xl font-semibold text-gray-800 mt-9 mb-3">
                    Product Specifications
                </h2>

                <p className="text-sm text-gray-500 mb-5">
                    Add product-specific details such as RAM, Storage,
                    Material, Battery, Skin Type, etc.
                </p>

                <div className="space-y-4">

                    {formData.specifications.map((specification, index) => (

                        <div
                            key={index}
                            className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center"
                        >

                            <input
                                type="text"
                                placeholder="Specification name (e.g. RAM)"
                                value={specification.name}
                                onChange={(e) =>
                                    handleSpecificationChange(
                                        index,
                                        "name",
                                        e.target.value
                                    )
                                }
                                className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                            />

                            <div className="flex gap-3">

                                <input
                                    type="text"
                                    placeholder="Value (e.g. 8GB)"
                                    value={specification.value}
                                    onChange={(e) =>
                                        handleSpecificationChange(
                                            index,
                                            "value",
                                            e.target.value
                                        )
                                    }
                                    className="w-full border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                                />

                                <button
                                    type="button"
                                    onClick={() => removeSpecification(index)}
                                    className="p-3 text-red-500 bg-red-50 rounded-lg hover:bg-red-100"
                                >
                                    <Trash2 size={20} />
                                </button>

                            </div>

                        </div>

                    ))}

                    <button
                        type="button"
                        onClick={addSpecification}
                        className="flex items-center gap-2 px-5 py-3 border border-violet-300 text-violet-700 rounded-lg font-semibold hover:bg-violet-50"
                    >
                        <Plus size={18} />
                        Add Specification
                    </button>

                </div>

                {/* PRODUCT STATUS */}

                <div className="mt-8 space-y-4">

                    <label className="flex items-center gap-3">

                        <input
                            type="checkbox"
                            name="isFeatured"
                            checked={formData.isFeatured}
                            onChange={handleChange}
                            className="w-4 h-4 accent-violet-700"
                        />

                        <span className="text-sm text-gray-700">
                            Mark as Featured Product
                        </span>

                    </label>

                    <label className="flex items-center gap-3">

                        <input
                            type="checkbox"
                            name="isActive"
                            checked={formData.isActive}
                            onChange={handleChange}
                            className="w-4 h-4 accent-violet-700"
                        />

                        <span className="text-sm text-gray-700">
                            Product Active
                        </span>

                    </label>

                </div>

                {/* SUBMIT BUTTONS */}

                <div className="flex justify-end gap-4 mt-10 pt-6 border-t">

                    <Link
                        to="/products"
                        className="px-6 py-3 rounded-lg border text-gray-600 hover:bg-gray-50"
                    >
                        Cancel
                    </Link>

                    <button
                        type="submit"
                        disabled={
                            loading ||
                            categoriesLoading ||
                            categories.length === 0
                        }
                        className="flex items-center gap-2 px-6 py-3 rounded-lg bg-violet-700 text-white hover:bg-violet-800 disabled:opacity-50"
                    >

                        <Save size={18} />

                        {loading ? "Saving..." : "Save Product"}

                    </button>

                </div>

            </form>

        </div>

    );

};

export default AddProduct;