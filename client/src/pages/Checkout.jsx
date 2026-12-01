import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import {
    ArrowLeft,
    MapPin,
    Truck,
    ShieldCheck,
    CreditCard,
    Tag,
    X,
} from "lucide-react";

import toast from "react-hot-toast";
import API_URL from "../config/api";

const Checkout = () => {

    const navigate = useNavigate();

    const [cartItems, setCartItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [placingOrder, setPlacingOrder] = useState(false);
    const [detectingLocation, setDetectingLocation] = useState(false);

    // Payment Method
    const [paymentMethod, setPaymentMethod] = useState("COD");

    // Coupon States
    const [couponCode, setCouponCode] = useState("");
    const [appliedCoupon, setAppliedCoupon] = useState(null);
    const [validatingCoupon, setValidatingCoupon] = useState(false);

    // Delivery Address
    const [address, setAddress] = useState({
        fullName: "",
        phone: "",
        street: "",
        city: "",
        state: "",
        pincode: "",
        country: "India",
    });


    // ==========================================
    // FETCH CART
    // ==========================================

    const fetchCart = async () => {
        try {
            const res = await fetch(`${API_URL}/cart`, {
                credentials: "include",
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Unable to fetch cart");
            }

            const items = data.cart?.items || [];

            setCartItems(items);

            if (items.length === 0) {
                toast.error("Your cart is empty");
                navigate("/products");
            }

        } catch (error) {
            toast.error(error.message);
            navigate("/cart");
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        fetchCart();
    }, []);


    // ==========================================
    // LOAD RAZORPAY
    // ==========================================

    const loadRazorpay = () => {
        return new Promise((resolve) => {

            if (window.Razorpay) {
                resolve(true);
                return;
            }

            const script = document.createElement("script");

            script.src = "https://checkout.razorpay.com/v1/checkout.js";

            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);

            document.body.appendChild(script);
        });
    };


    // ==========================================
    // DETECT CURRENT LOCATION
    // ==========================================

    const handleGetCurrentLocation = () => {

        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported by your browser");
            return;
        }

        setDetectingLocation(true);

        navigator.geolocation.getCurrentPosition(

            async (position) => {

                try {

                    const { latitude, longitude } = position.coords;

                    const res = await fetch(
                        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
                    );

                    if (!res.ok) {
                        throw new Error("Unable to detect address");
                    }

                    const data = await res.json();

                    setAddress((prev) => ({
                        ...prev,

                        street: [
                            data.locality,
                            data.principalSubdivisionCode,
                        ].filter(Boolean).join(", ") || data.locality || prev.street,

                        city: data.city || data.locality || prev.city,

                        state: data.principalSubdivision || prev.state,

                        pincode: data.postcode || prev.pincode,

                        country: data.countryName || prev.country,
                    }));

                    toast.success("Location detected successfully!");

                } catch (error) {

                    toast.error(error.message || "Unable to get address");

                } finally {

                    setDetectingLocation(false);

                }
            },

            (error) => {

                setDetectingLocation(false);

                if (error.code === 1) {
                    toast.error("Please allow location access in your browser");
                } else if (error.code === 2) {
                    toast.error("Location is currently unavailable");
                } else if (error.code === 3) {
                    toast.error("Location request timed out");
                } else {
                    toast.error("Unable to detect your location");
                }

            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0,
            }

        );
    };


    // ==========================================
    // HANDLE ADDRESS CHANGES
    // ==========================================

    const handleChange = (e) => {
        const { name, value } = e.target;

        setAddress((prev) => ({
            ...prev,
            [name]: value,
        }));
    };


    // ==========================================
    // PRICE CALCULATIONS
    // ==========================================

    const subtotal = cartItems.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

    const deliveryCharge = subtotal >= 999 ? 0 : 50;

    const discountAmount = appliedCoupon?.discount || 0;

    const totalAmount = Math.max(
        0,
        subtotal - discountAmount + deliveryCharge
    );


    // Format Price
    const formatPrice = (price) => {
        return `₹${Number(price || 0).toLocaleString("en-IN")}`;
    };


    // ==========================================
    // APPLY COUPON
    // ==========================================

    const handleApplyCoupon = async () => {
        if (!couponCode.trim()) {
            toast.error("Please enter a coupon code");
            return;
        }

        if (subtotal <= 0) {
            toast.error("Your cart is empty");
            return;
        }

        try {
            setValidatingCoupon(true);

            const { data } = await axios.post(
                `${API_URL}/coupons/validate`,
                {
                    code: couponCode.trim().toUpperCase(),
                    orderAmount: subtotal,
                },
                {
                    withCredentials: true,
                }
            );

            console.log("Coupon API Response:", data);

            // Check the actual coupon data instead of relying only on success
            if (
                data.couponCode &&
                data.discount !== undefined &&
                Number.isFinite(Number(data.discount))
            ) {
                setAppliedCoupon({
                    couponCode: data.couponCode,
                    discount: Number(data.discount),
                });

                setCouponCode("");

                toast.success(`${data.couponCode} applied successfully!`);
            } else {
                toast.error(data.message || "Invalid coupon response");
            }

        } catch (error) {
            console.error("Coupon Error:", error);

            toast.error(
                error.response?.data?.message ||
                "Unable to apply coupon"
            );

        } finally {
            setValidatingCoupon(false);
        }
    };

    // ==========================================
    // REMOVE COUPON
    // ==========================================

    const handleRemoveCoupon = () => {

        setAppliedCoupon(null);

        toast.success("Coupon removed successfully");

    };


    // ==========================================
    // PLACE ORDER
    // ==========================================

    const handlePlaceOrder = async (e) => {

        e.preventDefault();

        let razorpayOpened = false;

        try {

            setPlacingOrder(true);

            // Coupon code sent to backend
            const orderData = {
                shippingAddress: address,
                couponCode: appliedCoupon?.couponCode || null,
            };


            // ======================================
            // CASH ON DELIVERY
            // ======================================

            if (paymentMethod === "COD") {

                const { data } = await axios.post(
                    `${API_URL}/orders`,
                    orderData,
                    {
                        withCredentials: true,
                    }
                );

                if (data.success) {

                    window.dispatchEvent(new Event("cartUpdated"));

                    toast.success("Order placed successfully!");

                    navigate("/order-success", {
                        state: {
                            order: data.order,
                        },
                    });

                }

                return;
            }


            // ======================================
            // ONLINE PAYMENT - RAZORPAY
            // ======================================

            const isLoaded = await loadRazorpay();

            if (!isLoaded) {
                toast.error("Unable to load Razorpay. Please try again.");
                return;
            }


            // CREATE RAZORPAY ORDER

            const { data } = await axios.post(
                `${API_URL}/razorpay/create-order`,
                orderData,
                {
                    withCredentials: true,
                }
            );

            if (!data.success) {
                toast.error("Unable to create payment order.");
                return;
            }


            // RAZORPAY OPTIONS

            const options = {

                key: data.keyId,

                amount: data.razorpayOrder.amount,

                currency: data.razorpayOrder.currency,

                name: "CARTVIA",

                description: "Order Payment",

                order_id: data.razorpayOrder.id,

                prefill: {
                    name: address.fullName,
                    contact: address.phone,
                },

                theme: {
                    color: "#7c3aed",
                },


                // PAYMENT SUCCESS HANDLER

                handler: async function (response) {

                    try {

                        const verification = await axios.post(
                            `${API_URL}/razorpay/verify-payment`,
                            response,
                            {
                                withCredentials: true,
                            }
                        );

                        if (verification.data.success) {

                            window.dispatchEvent(new Event("cartUpdated"));

                            toast.success("Payment successful!");

                            navigate("/order-success", {
                                state: {
                                    order: verification.data.order,
                                },
                            });

                        }

                    } catch (error) {

                        console.error(
                            "Payment verification error:",
                            error
                        );

                        toast.error(
                            error.response?.data?.message ||
                            "Payment verification failed."
                        );

                    } finally {

                        setPlacingOrder(false);

                    }
                },


                // MODAL DISMISS

                modal: {

                    ondismiss: function () {

                        setPlacingOrder(false);

                    },

                },

            };


            const razorpay = new window.Razorpay(options);


            // PAYMENT FAILURE HANDLER

            razorpay.on("payment.failed", async function (response) {

                console.error(
                    "Razorpay Payment Failed:",
                    response.error
                );

                try {

                    const { data } = await axios.post(
                        `${API_URL}/razorpay/payment-failed`,
                        {
                            razorpay_payment_id:
                                response.error.metadata.payment_id,

                            razorpay_order_id:
                                response.error.metadata.order_id,
                        },
                        {
                            withCredentials: true,
                        }
                    );

                    if (data.success) {

                        toast.error(
                            "Payment failed. Your order status has been updated."
                        );

                    }

                } catch (error) {

                    console.error(
                        "Failed to record payment:",
                        error
                    );

                    toast.error(
                        "Payment failed. Your cart is safe. Please try again."
                    );

                } finally {

                    setPlacingOrder(false);

                }

            });


            razorpayOpened = true;

            razorpay.open();

        } catch (error) {

            console.error("Order error:", error);

            toast.error(
                error.response?.data?.message ||
                "Something went wrong. Please try again."
            );

        } finally {

            if (!razorpayOpened) {
                setPlacingOrder(false);
            }

        }
    };


    // ==========================================
    // LOADING SCREEN
    // ==========================================

    if (loading) {

        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">

                <div className="w-12 h-12 border-4 border-violet-600 border-t-transparent rounded-full animate-spin"></div>

            </div>
        );

    }


    // ==========================================
    // CHECKOUT UI
    // ==========================================

    return (

        <div className="min-h-screen bg-gray-50 py-12">

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                <Link
                    to="/cart"
                    className="inline-flex items-center gap-2 text-gray-500 hover:text-violet-600 mb-6"
                >
                    <ArrowLeft size={18} />
                    Back to Cart
                </Link>


                <div className="mb-10">

                    <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
                        Checkout
                    </h1>

                    <p className="text-gray-500 mt-2">
                        Complete your delivery information and place your order.
                    </p>

                </div>


                <form onSubmit={handlePlaceOrder}>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">


                        {/* ================================== */}
                        {/* DELIVERY ADDRESS */}
                        {/* ================================== */}

                        <div className="lg:col-span-2">

                            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">

                                <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-7">

                                    <div className="bg-violet-100 p-3 rounded-xl">
                                        <MapPin className="text-violet-700" size={22} />
                                    </div>

                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900">
                                            Delivery Address
                                        </h2>

                                        <p className="text-sm text-gray-500">
                                            Enter your shipping information.
                                        </p>
                                    </div>

                                </div>


                                <button
                                    type="button"
                                    onClick={handleGetCurrentLocation}
                                    disabled={detectingLocation}
                                    className="mb-6 flex w-full items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 font-semibold text-violet-700 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-60"
                                >

                                    <MapPin size={19} />

                                    {detectingLocation
                                        ? "Detecting Your Location..."
                                        : "Use My Current Location"}

                                </button>


                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">


                                    {/* Full Name */}

                                    <div className="md:col-span-2">

                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Full Name
                                        </label>

                                        <input
                                            type="text"
                                            name="fullName"
                                            value={address.fullName}
                                            onChange={handleChange}
                                            placeholder="Enter your full name"
                                            required
                                            className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                                        />

                                    </div>


                                    {/* Phone */}

                                    <div>

                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Phone Number
                                        </label>

                                        <input
                                            type="tel"
                                            name="phone"
                                            value={address.phone}
                                            onChange={handleChange}
                                            placeholder="Enter phone number"
                                            pattern="[0-9]{10}"
                                            maxLength="10"
                                            required
                                            className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                                        />

                                    </div>


                                    {/* Street */}

                                    <div>

                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Street / Address
                                        </label>

                                        <input
                                            type="text"
                                            name="street"
                                            value={address.street}
                                            onChange={handleChange}
                                            placeholder="House name, street"
                                            required
                                            className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                                        />

                                    </div>


                                    {/* City */}

                                    <div>

                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            City
                                        </label>

                                        <input
                                            type="text"
                                            name="city"
                                            value={address.city}
                                            onChange={handleChange}
                                            placeholder="Enter city"
                                            required
                                            className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                                        />

                                    </div>


                                    {/* State */}

                                    <div>

                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            State
                                        </label>

                                        <input
                                            type="text"
                                            name="state"
                                            value={address.state}
                                            onChange={handleChange}
                                            placeholder="Enter state"
                                            required
                                            className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                                        />

                                    </div>


                                    {/* Pincode */}

                                    <div>

                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Pincode
                                        </label>

                                        <input
                                            type="text"
                                            name="pincode"
                                            value={address.pincode}
                                            onChange={handleChange}
                                            placeholder="Enter pincode"
                                            pattern="[0-9]{6}"
                                            maxLength="6"
                                            required
                                            className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                                        />

                                    </div>


                                    {/* Country */}

                                    <div>

                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Country
                                        </label>

                                        <input
                                            type="text"
                                            name="country"
                                            value={address.country}
                                            onChange={handleChange}
                                            required
                                            className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
                                        />

                                    </div>

                                </div>

                            </div>



                            {/* ================================== */}
                            {/* PAYMENT METHOD */}
                            {/* ================================== */}

                            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mt-6">

                                <div className="flex items-center gap-3 mb-5">

                                    <div className="bg-green-100 p-3 rounded-xl">
                                        <CreditCard className="text-green-700" size={22} />
                                    </div>

                                    <div>

                                        <h2 className="text-xl font-bold text-gray-900">
                                            Payment Method
                                        </h2>

                                        <p className="text-sm text-gray-500">
                                            Choose your payment option.
                                        </p>

                                    </div>

                                </div>


                                <div className="space-y-4">


                                    {/* COD */}

                                    <label
                                        className={`flex items-center justify-between border-2 rounded-xl p-4 cursor-pointer transition ${paymentMethod === "COD"
                                            ? "border-violet-500 bg-violet-50"
                                            : "border-gray-200 hover:border-violet-300"
                                            }`}
                                    >

                                        <div className="flex items-center gap-3">

                                            <input
                                                type="radio"
                                                name="paymentMethod"
                                                value="COD"
                                                checked={paymentMethod === "COD"}
                                                onChange={(e) => setPaymentMethod(e.target.value)}
                                                className="accent-violet-600 w-5 h-5"
                                            />

                                            <div>

                                                <p className="font-semibold text-gray-800">
                                                    Cash on Delivery
                                                </p>

                                                <p className="text-sm text-gray-500">
                                                    Pay when your order arrives.
                                                </p>

                                            </div>

                                        </div>

                                        <Truck className="text-violet-600" size={22} />

                                    </label>



                                    {/* Razorpay */}

                                    <label
                                        className={`flex items-center justify-between border-2 rounded-xl p-4 cursor-pointer transition ${paymentMethod === "Razorpay"
                                            ? "border-violet-500 bg-violet-50"
                                            : "border-gray-200 hover:border-violet-300"
                                            }`}
                                    >

                                        <div className="flex items-center gap-3">

                                            <input
                                                type="radio"
                                                name="paymentMethod"
                                                value="Razorpay"
                                                checked={paymentMethod === "Razorpay"}
                                                onChange={(e) => setPaymentMethod(e.target.value)}
                                                className="accent-violet-600 w-5 h-5"
                                            />

                                            <div>

                                                <p className="font-semibold text-gray-800">
                                                    Online Payment
                                                </p>

                                                <p className="text-sm text-gray-500">
                                                    Pay securely using Razorpay.
                                                </p>

                                            </div>

                                        </div>

                                        <ShieldCheck className="text-green-600" size={23} />

                                    </label>

                                </div>

                            </div>

                        </div>



                        {/* ================================== */}
                        {/* ORDER SUMMARY */}
                        {/* ================================== */}

                        <div>

                            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">

                                <h2 className="text-xl font-bold text-gray-900 mb-6">
                                    Order Summary
                                </h2>


                                {/* CART ITEMS */}

                                <div className="space-y-5 mb-6">

                                    {cartItems.map((item) => (

                                        <div
                                            key={item._id}
                                            className="flex items-center gap-4"
                                        >

                                            <img
                                                src={item.product?.images?.[0]}
                                                alt={item.product?.productName}
                                                className="w-16 h-16 rounded-xl object-cover bg-gray-100"
                                            />

                                            <div className="flex-1 min-w-0">

                                                <p className="font-semibold text-gray-800 truncate">
                                                    {item.product?.productName || "Product"}
                                                </p>

                                                <p className="text-sm text-gray-500">
                                                    Qty: {item.quantity}
                                                </p>

                                            </div>

                                            <p className="font-semibold text-gray-800">
                                                {formatPrice(item.price * item.quantity)}
                                            </p>

                                        </div>

                                    ))}

                                </div>



                                {/* ================================== */}
                                {/* COUPON SECTION */}
                                {/* ================================== */}

                                <div className="border-t border-gray-200 pt-5 mb-5">

                                    <div className="flex items-center gap-2 mb-4">

                                        <Tag size={19} className="text-violet-600" />

                                        <h3 className="font-bold text-gray-900">
                                            Apply Coupon
                                        </h3>

                                    </div>


                                    {!appliedCoupon ? (

                                        <div className="flex gap-2">

                                            <input
                                                type="text"
                                                value={couponCode}
                                                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                                placeholder="Enter coupon code"
                                                disabled={validatingCoupon || placingOrder}
                                                className="min-w-0 flex-1 border border-gray-200 rounded-xl px-3 py-3 outline-none focus:ring-2 focus:ring-violet-500 uppercase"
                                            />

                                            <button
                                                type="button"
                                                onClick={handleApplyCoupon}
                                                disabled={validatingCoupon || placingOrder}
                                                className="bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white px-4 rounded-xl font-semibold transition"
                                            >

                                                {validatingCoupon
                                                    ? "Checking..."
                                                    : "Apply"}

                                            </button>

                                        </div>

                                    ) : (

                                        <div className="bg-green-50 border border-green-200 rounded-xl p-4">

                                            <div className="flex items-center justify-between">

                                                <div className="flex items-center gap-2">

                                                    <Tag size={18} className="text-green-600" />

                                                    <div>

                                                        <p className="font-bold text-green-700">
                                                            {appliedCoupon.couponCode}
                                                        </p>

                                                        <p className="text-xs text-green-600">
                                                            Coupon applied successfully
                                                        </p>

                                                    </div>

                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={handleRemoveCoupon}
                                                    disabled={placingOrder}
                                                    className="text-red-500 hover:text-red-700 disabled:opacity-50"
                                                    title="Remove coupon"
                                                >

                                                    <X size={20} />

                                                </button>

                                            </div>

                                            <p className="text-sm font-semibold text-green-700 mt-3">
                                                You saved {formatPrice(discountAmount)}!
                                            </p>

                                        </div>

                                    )}

                                </div>



                                {/* ================================== */}
                                {/* PRICE DETAILS */}
                                {/* ================================== */}

                                <div className="border-t border-gray-200 pt-5 space-y-4">


                                    {/* Subtotal */}

                                    <div className="flex justify-between text-gray-500">

                                        <span>Subtotal</span>

                                        <span className="font-semibold text-gray-800">
                                            {formatPrice(subtotal)}
                                        </span>

                                    </div>



                                    {/* Coupon Discount */}

                                    {appliedCoupon && (

                                        <div className="flex justify-between text-green-600">

                                            <span>
                                                Coupon Discount
                                            </span>

                                            <span className="font-semibold">
                                                - {formatPrice(discountAmount)}
                                            </span>

                                        </div>

                                    )}



                                    {/* Delivery */}

                                    <div className="flex justify-between text-gray-500">

                                        <span>Delivery</span>

                                        <span className="font-semibold text-gray-800">
                                            {deliveryCharge === 0
                                                ? "FREE"
                                                : formatPrice(deliveryCharge)}
                                        </span>

                                    </div>



                                    {/* Total */}

                                    <div className="border-t border-gray-200 pt-4 flex justify-between">

                                        <span className="font-bold text-gray-900">
                                            Total
                                        </span>

                                        <span className="text-2xl font-bold text-violet-600">
                                            {formatPrice(totalAmount)}
                                        </span>

                                    </div>

                                </div>



                                {/* PLACE ORDER BUTTON */}

                                <button
                                    type="submit"
                                    disabled={placingOrder || validatingCoupon}
                                    className="w-full mt-7 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white py-4 rounded-xl font-semibold transition"
                                >

                                    {placingOrder
                                        ? "Processing..."
                                        : paymentMethod === "COD"
                                            ? "Place Order"
                                            : `Pay ${formatPrice(totalAmount)}`}

                                </button>



                                {/* SECURITY INFORMATION */}

                                <div className="mt-6 space-y-4">

                                    <div className="flex items-center gap-3 text-sm text-gray-500">

                                        <Truck size={19} className="text-violet-600" />

                                        Free delivery above ₹999

                                    </div>

                                    <div className="flex items-center gap-3 text-sm text-gray-500">

                                        <ShieldCheck size={19} className="text-violet-600" />

                                        Secure checkout

                                    </div>

                                </div>

                            </div>

                        </div>

                    </div>

                </form>

            </div>

        </div>

    );
};

export default Checkout;