import { useEffect, useState } from "react";

import {
    TicketPercent,
    Search,
    Loader2,
    CalendarDays,
    Tag,
    Users,
    Plus,
    X,
    Pencil,
    Trash2,
    Power,
} from "lucide-react";

import toast from "react-hot-toast";
import API_URL from "../../config/api";

const initialFormData = {
    code: "",
    discountType: "percentage",
    discountValue: "",
    minOrderAmount: 0,
    maxDiscount: "",
    usageLimit: "",
    expiryDate: "",
    isActive: true,
};

const AdminCoupons = () => {

    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    const [showModal, setShowModal] = useState(false);
    const [saving, setSaving] = useState(false);

    const [editingCoupon, setEditingCoupon] = useState(null);

    const [formData, setFormData] = useState(initialFormData);

    // Fetch coupons
    const fetchCoupons = async () => {
        try {
            const response = await fetch(`${API_URL}/coupons`, {
                credentials: "include",
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch coupons");
            }

            setCoupons(data.coupons || []);

        } catch (error) {
            toast.error(error.message);

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCoupons();
    }, []);

    // Check expiry
    const isExpired = (expiryDate) => {
        return new Date(expiryDate) < new Date();
    };

    // Format date for date input using local date
    const formatDateForInput = (date) => {
        const selectedDate = new Date(date);

        const year = selectedDate.getFullYear();
        const month = String(selectedDate.getMonth() + 1).padStart(2, "0");
        const day = String(selectedDate.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    // Summary values
    const activeCoupons = coupons.filter(
        (coupon) => coupon.isActive && !isExpired(coupon.expiryDate)
    );

    const expiredCoupons = coupons.filter(
        (coupon) => isExpired(coupon.expiryDate)
    );

    // Search
    const filteredCoupons = coupons.filter((coupon) =>
        coupon.code.toLowerCase().includes(search.toLowerCase())
    );

    // Open Add Coupon Modal
    const handleAdd = () => {
        setEditingCoupon(null);
        setFormData({ ...initialFormData });
        setShowModal(true);
    };

    // Open Edit Coupon Modal
    const handleEdit = (coupon) => {
        setEditingCoupon(coupon);

        setFormData({
            code: coupon.code,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
            minOrderAmount: coupon.minOrderAmount || 0,
            maxDiscount: coupon.maxDiscount ?? "",
            usageLimit: coupon.usageLimit ?? "",
            expiryDate: formatDateForInput(coupon.expiryDate),
            isActive: coupon.isActive,
        });

        setShowModal(true);
    };

    // Handle input changes
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    // Validate form
    const validateForm = () => {

        if (!formData.code.trim()) {
            toast.error("Please enter a coupon code");
            return false;
        }

        if (Number(formData.discountValue) <= 0) {
            toast.error("Enter a valid discount value");
            return false;
        }

        if (
            formData.discountType === "percentage" &&
            Number(formData.discountValue) > 100
        ) {
            toast.error("Percentage discount cannot exceed 100%");
            return false;
        }

        if (Number(formData.minOrderAmount) < 0) {
            toast.error("Minimum order amount cannot be negative");
            return false;
        }

        if (
            formData.maxDiscount !== "" &&
            Number(formData.maxDiscount) <= 0
        ) {
            toast.error("Maximum discount must be greater than zero");
            return false;
        }

        if (
            formData.usageLimit !== "" &&
            Number(formData.usageLimit) <= 0
        ) {
            toast.error("Usage limit must be greater than zero");
            return false;
        }

        if (!formData.expiryDate) {
            toast.error("Please select an expiry date");
            return false;
        }

        if (
            new Date(`${formData.expiryDate}T23:59:59`) < new Date()
        ) {
            toast.error("Please select a future expiry date");
            return false;
        }

        return true;
    };

    // Create or Update Coupon
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        try {
            setSaving(true);

            const isEditing = Boolean(editingCoupon);

            const url = isEditing
                ? `${API_URL}/coupons/${editingCoupon._id}`
                : `${API_URL}/coupons`;

            const response = await fetch(url, {
                method: isEditing ? "PUT" : "POST",

                headers: {
                    "Content-Type": "application/json",
                },

                credentials: "include",

                body: JSON.stringify({
                    ...formData,

                    code: formData.code.trim().toUpperCase(),

                    discountValue: Number(formData.discountValue),

                    minOrderAmount: Number(formData.minOrderAmount),

                    maxDiscount:
                        formData.maxDiscount === ""
                            ? null
                            : Number(formData.maxDiscount),

                    usageLimit:
                        formData.usageLimit === ""
                            ? null
                            : Number(formData.usageLimit),

                    expiryDate: new Date(
                        `${formData.expiryDate}T23:59:59`
                    ).toISOString(),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    `Failed to ${isEditing ? "update" : "create"} coupon`
                );
            }

            toast.success(
                isEditing
                    ? "Coupon updated successfully!"
                    : "Coupon created successfully!"
            );

            setShowModal(false);
            setEditingCoupon(null);

            await fetchCoupons();

        } catch (error) {
            toast.error(error.message);

        } finally {
            setSaving(false);
        }
    };

    // Delete Coupon
    const handleDelete = (coupon) => {

        toast.custom((t) => (
            <div className="w-full max-w-sm rounded-xl border bg-white p-5 shadow-xl">

                <div className="flex items-start gap-3">

                    <div className="rounded-full bg-red-100 p-2 text-red-600">
                        <Trash2 size={20} />
                    </div>

                    <div>
                        <h3 className="font-bold text-gray-800">
                            Delete Coupon?
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                            Are you sure you want to delete{" "}
                            <span className="font-semibold text-violet-700">
                                {coupon.code}
                            </span>
                            ?
                        </p>
                    </div>

                </div>

                <div className="mt-5 flex justify-end gap-3">

                    <button
                        onClick={() => toast.dismiss(t.id)}
                        className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                    >
                        Cancel
                    </button>

                    <button
                        onClick={async () => {
                            toast.dismiss(t.id);
                            await confirmDelete(coupon._id);
                        }}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                    >
                        Delete
                    </button>

                </div>

            </div>
        ), {
            duration: Infinity,
        });
    };

    const confirmDelete = async (couponId) => {
        try {
            const response = await fetch(
                `${API_URL}/coupons/${couponId}`,
                {
                    method: "DELETE",
                    credentials: "include",
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to delete coupon");
            }

            toast.success("Coupon deleted successfully!");

            await fetchCoupons();

        } catch (error) {
            toast.error(error.message);
        }
    };

    // Activate / Deactivate Coupon
    const handleToggleStatus = async (coupon) => {
        try {
            const response = await fetch(
                `${API_URL}/coupons/${coupon._id}`,
                {
                    method: "PUT",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    credentials: "include",

                    body: JSON.stringify({
                        isActive: !coupon.isActive,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to update coupon status"
                );
            }

            toast.success(
                coupon.isActive
                    ? "Coupon deactivated!"
                    : "Coupon activated!"
            );

            await fetchCoupons();

        } catch (error) {
            toast.error(error.message);
        }
    };

    return (

        <div className="min-h-screen bg-gray-50 p-4 sm:p-6">

            {/* Header */}
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                <div>
                    <h1 className="text-2xl font-bold text-gray-800">
                        Coupons
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Manage your store discount coupons
                    </p>
                </div>

                <button
                    onClick={handleAdd}
                    className="flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-3 font-medium text-white transition hover:bg-violet-700"
                >
                    <Plus size={19} />
                    Add Coupon
                </button>

            </div>

            {/* Summary Cards */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">

                <div className="rounded-xl border bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-4">

                        <div className="rounded-xl bg-violet-100 p-3 text-violet-600">
                            <TicketPercent size={25} />
                        </div>

                        <div>
                            <p className="text-sm text-gray-500">
                                Total Coupons
                            </p>

                            <h2 className="text-2xl font-bold text-gray-800">
                                {coupons.length}
                            </h2>
                        </div>

                    </div>
                </div>

                <div className="rounded-xl border bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-4">

                        <div className="rounded-xl bg-green-100 p-3 text-green-600">
                            <Tag size={25} />
                        </div>

                        <div>
                            <p className="text-sm text-gray-500">
                                Active Coupons
                            </p>

                            <h2 className="text-2xl font-bold text-gray-800">
                                {activeCoupons.length}
                            </h2>
                        </div>

                    </div>
                </div>

                <div className="rounded-xl border bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-4">

                        <div className="rounded-xl bg-red-100 p-3 text-red-600">
                            <CalendarDays size={25} />
                        </div>

                        <div>
                            <p className="text-sm text-gray-500">
                                Expired Coupons
                            </p>

                            <h2 className="text-2xl font-bold text-gray-800">
                                {expiredCoupons.length}
                            </h2>
                        </div>

                    </div>
                </div>

            </div>

            {/* Search */}
            <div className="mb-6">
                <div className="relative max-w-md">

                    <Search
                        size={19}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                        type="text"
                        placeholder="Search coupon code..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-lg border bg-white py-3 pl-10 pr-4 outline-none focus:border-violet-500"
                    />

                </div>
            </div>

            {/* Coupons Table */}
            <div className="overflow-hidden rounded-xl border bg-white shadow-sm">

                {loading ? (

                    <div className="flex justify-center py-16">
                        <Loader2
                            className="animate-spin text-violet-600"
                            size={30}
                        />
                    </div>

                ) : filteredCoupons.length === 0 ? (

                    <div className="py-16 text-center">

                        <TicketPercent
                            size={40}
                            className="mx-auto mb-3 text-gray-300"
                        />

                        <p className="font-medium text-gray-600">
                            No coupons found
                        </p>

                        <p className="mt-1 text-sm text-gray-400">
                            Create a coupon to get started.
                        </p>

                    </div>

                ) : (

                    <div className="overflow-x-auto">

                        <table className="w-full min-w-[1050px] text-left">

                            <thead className="border-b bg-gray-50">
                                <tr className="text-sm text-gray-600">

                                    <th className="px-5 py-4">Coupon Code</th>
                                    <th className="px-5 py-4">Discount</th>
                                    <th className="px-5 py-4">Minimum Order</th>
                                    <th className="px-5 py-4">Usage</th>
                                    <th className="px-5 py-4">Expiry Date</th>
                                    <th className="px-5 py-4">Status</th>
                                    <th className="px-5 py-4">Actions</th>

                                </tr>
                            </thead>

                            <tbody className="divide-y">

                                {filteredCoupons.map((coupon) => {

                                    const expired = isExpired(coupon.expiryDate);

                                    return (

                                        <tr
                                            key={coupon._id}
                                            className="transition hover:bg-gray-50"
                                        >

                                            {/* Coupon Code */}
                                            <td className="px-5 py-4">
                                                <span className="rounded-lg bg-violet-50 px-3 py-2 font-bold text-violet-700">
                                                    {coupon.code}
                                                </span>
                                            </td>

                                            {/* Discount */}
                                            <td className="px-5 py-4 text-sm font-medium text-gray-700">
                                                {coupon.discountType === "percentage"
                                                    ? `${coupon.discountValue}% OFF`
                                                    : `₹${coupon.discountValue} OFF`}
                                            </td>

                                            {/* Minimum Order */}
                                            <td className="px-5 py-4 text-sm text-gray-600">
                                                ₹{coupon.minOrderAmount || 0}
                                            </td>

                                            {/* Usage */}
                                            <td className="px-5 py-4 text-sm text-gray-600">
                                                <div className="flex items-center gap-1">
                                                    <Users size={15} />
                                                    {coupon.usedCount || 0}
                                                    {" / "}
                                                    {coupon.usageLimit ?? "Unlimited"}
                                                </div>
                                            </td>

                                            {/* Expiry Date */}
                                            <td className="px-5 py-4 text-sm text-gray-600">
                                                {new Date(
                                                    coupon.expiryDate
                                                ).toLocaleDateString()}
                                            </td>

                                            {/* Status */}
                                            <td className="px-5 py-4">

                                                <span
                                                    className={`rounded-full px-3 py-1 text-xs font-medium ${expired
                                                            ? "bg-red-100 text-red-600"
                                                            : coupon.isActive
                                                                ? "bg-green-100 text-green-700"
                                                                : "bg-gray-100 text-gray-600"
                                                        }`}
                                                >
                                                    {expired
                                                        ? "Expired"
                                                        : coupon.isActive
                                                            ? "Active"
                                                            : "Inactive"}
                                                </span>

                                            </td>

                                            {/* Actions */}
                                            <td className="px-5 py-4">

                                                <div className="flex items-center gap-2">

                                                    <button
                                                        onClick={() => handleEdit(coupon)}
                                                        title="Edit Coupon"
                                                        className="rounded-lg bg-violet-50 p-2 text-violet-600 transition hover:bg-violet-100"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        onClick={() => handleToggleStatus(coupon)}
                                                        disabled={expired}
                                                        title={
                                                            coupon.isActive
                                                                ? "Deactivate Coupon"
                                                                : "Activate Coupon"
                                                        }
                                                        className="rounded-lg bg-blue-50 p-2 text-blue-600 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40"
                                                    >
                                                        <Power size={17} />
                                                    </button>

                                                    <button
                                                        onClick={() => handleDelete(coupon)}
                                                        title="Delete Coupon"
                                                        className="rounded-lg bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>

                                                </div>

                                            </td>

                                        </tr>

                                    );
                                })}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

            {/* Add / Edit Coupon Modal */}
            {showModal && (

                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-xl">

                        {/* Modal Header */}
                        <div className="flex items-center justify-between border-b p-5">

                            <div>
                                <h2 className="text-xl font-bold text-gray-800">
                                    {editingCoupon ? "Edit Coupon" : "Create New Coupon"}
                                </h2>

                                <p className="mt-1 text-sm text-gray-500">
                                    {editingCoupon
                                        ? "Update your coupon details"
                                        : "Add a discount coupon to your store"}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowModal(false)}
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                            >
                                <X size={21} />
                            </button>

                        </div>

                        {/* Form */}
                        <form
                            onSubmit={handleSubmit}
                            className="space-y-4 p-5"
                        >

                            {/* Coupon Code */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Coupon Code *
                                </label>

                                <input
                                    type="text"
                                    name="code"
                                    value={formData.code}
                                    onChange={handleChange}
                                    placeholder="Example: CARTVIA10"
                                    required
                                    className="w-full rounded-lg border px-4 py-3 uppercase outline-none focus:border-violet-500"
                                />
                            </div>

                            {/* Discount Type */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Discount Type *
                                </label>

                                <select
                                    name="discountType"
                                    value={formData.discountType}
                                    onChange={handleChange}
                                    className="w-full rounded-lg border px-4 py-3 outline-none focus:border-violet-500"
                                >
                                    <option value="percentage">
                                        Percentage (%)
                                    </option>

                                    <option value="fixed">
                                        Fixed Amount (₹)
                                    </option>
                                </select>
                            </div>

                            {/* Discount Value */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Discount Value *
                                </label>

                                <input
                                    type="number"
                                    name="discountValue"
                                    value={formData.discountValue}
                                    onChange={handleChange}
                                    placeholder="Enter discount value"
                                    min="1"
                                    max={
                                        formData.discountType === "percentage"
                                            ? "100"
                                            : undefined
                                    }
                                    required
                                    className="w-full rounded-lg border px-4 py-3 outline-none focus:border-violet-500"
                                />
                            </div>

                            {/* Minimum Order */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Minimum Order Amount (₹)
                                </label>

                                <input
                                    type="number"
                                    name="minOrderAmount"
                                    value={formData.minOrderAmount}
                                    onChange={handleChange}
                                    min="0"
                                    className="w-full rounded-lg border px-4 py-3 outline-none focus:border-violet-500"
                                />
                            </div>

                            {/* Maximum Discount */}
                            {formData.discountType === "percentage" && (
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-700">
                                        Maximum Discount (₹)
                                    </label>

                                    <input
                                        type="number"
                                        name="maxDiscount"
                                        value={formData.maxDiscount}
                                        onChange={handleChange}
                                        min="1"
                                        placeholder="Leave empty for unlimited"
                                        className="w-full rounded-lg border px-4 py-3 outline-none focus:border-violet-500"
                                    />
                                </div>
                            )}

                            {/* Usage Limit */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Usage Limit
                                </label>

                                <input
                                    type="number"
                                    name="usageLimit"
                                    value={formData.usageLimit}
                                    onChange={handleChange}
                                    min="1"
                                    placeholder="Leave empty for unlimited"
                                    className="w-full rounded-lg border px-4 py-3 outline-none focus:border-violet-500"
                                />
                            </div>

                            {/* Expiry Date */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Expiry Date *
                                </label>

                                <input
                                    type="date"
                                    name="expiryDate"
                                    value={formData.expiryDate}
                                    onChange={handleChange}
                                    min={formatDateForInput(new Date())}
                                    required
                                    className="w-full rounded-lg border px-4 py-3 outline-none focus:border-violet-500"
                                />
                            </div>

                            {/* Active Status */}
                            <label className="flex cursor-pointer items-center gap-3">

                                <input
                                    type="checkbox"
                                    name="isActive"
                                    checked={formData.isActive}
                                    onChange={handleChange}
                                    className="h-4 w-4 accent-violet-600"
                                />

                                <span className="text-sm font-medium text-gray-700">
                                    Activate this coupon
                                </span>

                            </label>

                            {/* Buttons */}
                            <div className="flex justify-end gap-3 border-t pt-5">

                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="rounded-lg border px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >

                                    {saving && (
                                        <Loader2
                                            size={17}
                                            className="animate-spin"
                                        />
                                    )}

                                    {editingCoupon ? "Update Coupon" : "Create Coupon"}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>
    );
};

export default AdminCoupons;