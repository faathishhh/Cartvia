import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    Package,
    ShoppingBag,
    CalendarDays,
    ChevronRight,
    Eye,
    MapPin,
    CreditCard,
    CheckCircle2,
    Circle,
    Clock,
    Truck,
    PackageCheck,
    ClipboardCheck,
    XCircle,
    RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";
import API_URL from "../config/api";

const MyOrders = () => {

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [refreshing, setRefreshing] = useState(false);


    // ==========================================
    // ORDER TRACKING STEPS
    // ==========================================

    const trackingSteps = [
        {
            status: "Pending",
            title: "Order Placed",
            description: "We have received your order.",
            icon: ClipboardCheck,
        },
        {
            status: "Confirmed",
            title: "Order Confirmed",
            description: "Your order has been confirmed.",
            icon: CheckCircle2,
        },
        {
            status: "Processing",
            title: "Processing",
            description: "Your order is being prepared.",
            icon: Package,
        },
        {
            status: "Shipped",
            title: "Shipped",
            description: "Your order is on its way.",
            icon: Truck,
        },
        {
            status: "Delivered",
            title: "Delivered",
            description: "Your order has been delivered.",
            icon: PackageCheck,
        },
    ];


    // ==========================================
    // FETCH CUSTOMER ORDERS
    // ==========================================

    const fetchOrders = async () => {

        try {

            const response = await fetch(
                `${API_URL}/my-orders`,
                {
                    credentials: "include",
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to fetch orders"
                );
            }

            if (data.success) {

                setOrders(data.orders);

                // Update selected order with latest status
                setSelectedOrder((previous) => {

                    if (!previous) return null;

                    return (
                        data.orders.find(
                            (order) => order._id === previous._id
                        ) || previous
                    );

                });

            }

        } catch (error) {

            console.error("Fetch Orders Error:", error);

            toast.error(error.message);

        } finally {

            setLoading(false);
            setRefreshing(false);

        }
    };


    useEffect(() => {
        fetchOrders();
    }, []);


    // ==========================================
    // REFRESH ORDERS
    // ==========================================

    const handleRefresh = async () => {

        setRefreshing(true);

        await fetchOrders();

        toast.success("Orders updated");

    };


    // ==========================================
    // STATUS COLORS
    // ==========================================

    const getStatusStyle = (status) => {

        const styles = {
            Pending: "bg-yellow-100 text-yellow-700",
            Confirmed: "bg-blue-100 text-blue-700",
            Processing: "bg-purple-100 text-purple-700",
            Shipped: "bg-indigo-100 text-indigo-700",
            Delivered: "bg-green-100 text-green-700",
            Cancelled: "bg-red-100 text-red-700",
        };

        return styles[status] || "bg-gray-100 text-gray-700";
    };


    // ==========================================
    // TRACKING TIMELINE
    // ==========================================

    const OrderTimeline = ({ status }) => {

        const currentIndex = trackingSteps.findIndex(
            (step) => step.status === status
        );

        if (status === "Cancelled") {

            return (
                <div className="bg-red-50 border border-red-200 rounded-xl p-5">

                    <div className="flex items-center gap-3">

                        <XCircle
                            size={28}
                            className="text-red-600"
                        />

                        <div>
                            <h3 className="font-bold text-red-700">
                                Order Cancelled
                            </h3>

                            <p className="text-sm text-red-600 mt-1">
                                This order has been cancelled.
                            </p>
                        </div>

                    </div>

                </div>
            );
        }

        return (

            <div className="space-y-0">

                {trackingSteps.map((step, index) => {

                    const Icon = step.icon;

                    const completed = index <= currentIndex;

                    const current = index === currentIndex;

                    return (

                        <div
                            key={step.status}
                            className="flex gap-4 relative"
                        >

                            {/* Timeline Line */}

                            <div className="flex flex-col items-center">

                                <div
                                    className={`w-11 h-11 rounded-full flex items-center justify-center z-10 ${completed
                                            ? "bg-violet-600 text-white"
                                            : "bg-gray-100 text-gray-400"
                                        }`}
                                >

                                    {completed ? (
                                        <Icon size={21} />
                                    ) : (
                                        <Circle size={21} />
                                    )}

                                </div>

                                {index !== trackingSteps.length - 1 && (

                                    <div
                                        className={`w-1 h-12 ${index < currentIndex
                                                ? "bg-violet-600"
                                                : "bg-gray-200"
                                            }`}
                                    />

                                )}

                            </div>


                            {/* Timeline Information */}

                            <div className="pt-1 pb-7">

                                <div className="flex items-center gap-2 flex-wrap">

                                    <h4
                                        className={`font-semibold ${completed
                                                ? "text-gray-900"
                                                : "text-gray-400"
                                            }`}
                                    >
                                        {step.title}
                                    </h4>

                                    {current && (

                                        <span className="text-xs bg-violet-100 text-violet-700 px-2 py-1 rounded-full font-semibold">
                                            Current Status
                                        </span>

                                    )}

                                </div>

                                <p className="text-sm text-gray-500 mt-1">
                                    {step.description}
                                </p>

                            </div>

                        </div>

                    );

                })}

            </div>

        );
    };


    // ==========================================
    // LOADING SCREEN
    // ==========================================

    if (loading) {

        return (

            <div className="min-h-screen flex items-center justify-center bg-gray-50">

                <div className="w-12 h-12 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />

            </div>

        );

    }


    // ==========================================
    // MAIN PAGE
    // ==========================================

    return (

        <div className="min-h-screen bg-gray-50 px-4 py-10">

            <div className="max-w-6xl mx-auto">


                {/* HEADER */}

                <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                    <div>

                        <h1 className="text-3xl font-bold text-gray-800">
                            My Orders
                        </h1>

                        <p className="text-gray-500 mt-2">
                            Track and manage your CARTVIA purchases.
                        </p>

                    </div>

                    <button
                        onClick={handleRefresh}
                        disabled={refreshing}
                        className="flex items-center justify-center gap-2 bg-white border border-gray-200 px-5 py-3 rounded-xl text-violet-700 font-semibold hover:bg-violet-50 disabled:opacity-50"
                    >

                        <RefreshCw
                            size={18}
                            className={refreshing ? "animate-spin" : ""}
                        />

                        Refresh Orders

                    </button>

                </div>


                {/* ORDER COUNT */}

                <div className="bg-white rounded-xl shadow-sm border p-5 mb-6 flex items-center gap-4">

                    <div className="bg-violet-100 p-3 rounded-xl">

                        <Package
                            className="text-violet-700"
                            size={27}
                        />

                    </div>

                    <div>

                        <p className="text-sm text-gray-500">
                            Total Orders
                        </p>

                        <h2 className="text-2xl font-bold text-gray-800">
                            {orders.length}
                        </h2>

                    </div>

                </div>


                {/* EMPTY ORDERS */}

                {orders.length === 0 ? (

                    <div className="bg-white rounded-2xl shadow-sm p-12 text-center">

                        <div className="bg-violet-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto">

                            <ShoppingBag
                                size={35}
                                className="text-violet-600"
                            />

                        </div>

                        <h2 className="text-xl font-bold text-gray-800 mt-5">
                            No Orders Yet
                        </h2>

                        <p className="text-gray-500 mt-2">
                            You haven't placed any orders yet.
                        </p>

                        <Link
                            to="/products"
                            className="inline-block mt-6 bg-violet-600 hover:bg-violet-700 text-white px-7 py-3 rounded-xl font-semibold"
                        >
                            Start Shopping
                        </Link>

                    </div>

                ) : (

                    /* ORDERS LIST */

                    <div className="space-y-5">

                        {orders.map((order) => (

                            <div
                                key={order._id}
                                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
                            >

                                {/* ORDER HEADER */}

                                <div className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b">

                                    <div>

                                        <p className="text-xs text-gray-500">
                                            ORDER ID
                                        </p>

                                        <p className="font-semibold text-violet-700 mt-1">
                                            #{order._id.slice(-8).toUpperCase()}
                                        </p>

                                    </div>


                                    <div>

                                        <p className="text-xs text-gray-500">
                                            ORDER DATE
                                        </p>

                                        <p className="flex items-center gap-2 text-sm text-gray-700 mt-1">

                                            <CalendarDays size={15} />

                                            {new Date(
                                                order.createdAt
                                            ).toLocaleDateString()}

                                        </p>

                                    </div>


                                    <div>

                                        <p className="text-xs text-gray-500">
                                            TOTAL AMOUNT
                                        </p>

                                        <p className="font-bold text-gray-800 mt-1">
                                            ₹{order.totalAmount}
                                        </p>

                                    </div>


                                    <div>

                                        <span
                                            className={`inline-block px-4 py-2 rounded-full text-xs font-semibold ${getStatusStyle(
                                                order.orderStatus
                                            )}`}
                                        >
                                            {order.orderStatus}
                                        </span>

                                    </div>

                                </div>


                                {/* ORDER PRODUCTS */}

                                <div className="p-5">

                                    <div className="space-y-4">

                                        {order.items?.map((item, index) => (

                                            <div
                                                key={index}
                                                className="flex items-center gap-4"
                                            >

                                                <img
                                                    src={item.image}
                                                    alt={item.productName}
                                                    className="w-16 h-16 object-cover rounded-xl bg-gray-100"
                                                />

                                                <div className="flex-1">

                                                    <h3 className="font-semibold text-gray-800">
                                                        {item.productName}
                                                    </h3>

                                                    <p className="text-sm text-gray-500 mt-1">
                                                        Quantity: {item.quantity}
                                                    </p>

                                                </div>

                                                <p className="font-semibold text-gray-800">
                                                    ₹{item.price * item.quantity}
                                                </p>

                                            </div>

                                        ))}

                                    </div>


                                    {/* FOOTER */}

                                    <div className="border-t mt-5 pt-4 flex justify-between items-center">

                                        <p className="text-sm text-gray-500">
                                            {order.items?.length || 0} product(s)
                                        </p>

                                        <button
                                            onClick={() => setSelectedOrder(order)}
                                            className="flex items-center gap-2 text-violet-700 hover:text-violet-900 font-semibold text-sm"
                                        >

                                            <Eye size={17} />

                                            Track Order

                                            <ChevronRight size={17} />

                                        </button>

                                    </div>

                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </div>


            {/* ====================================== */}
            {/* ORDER TRACKING MODAL */}
            {/* ====================================== */}

            {selectedOrder && (

                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

                    <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-xl">


                        {/* MODAL HEADER */}

                        <div className="flex justify-between items-center p-5 border-b">

                            <div>

                                <h2 className="text-xl font-bold text-gray-800">
                                    Track Your Order
                                </h2>

                                <p className="text-sm text-violet-600 mt-1">
                                    #{selectedOrder._id.slice(-8).toUpperCase()}
                                </p>

                            </div>

                            <button
                                onClick={() => setSelectedOrder(null)}
                                className="text-gray-500 hover:text-red-500 text-2xl"
                            >
                                &times;
                            </button>

                        </div>


                        <div className="p-5 space-y-7">


                            {/* CURRENT STATUS */}

                            <div className="bg-violet-50 rounded-xl p-5">

                                <p className="text-sm text-gray-500 mb-2">
                                    Current Order Status
                                </p>

                                <span
                                    className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${getStatusStyle(
                                        selectedOrder.orderStatus
                                    )}`}
                                >
                                    {selectedOrder.orderStatus}
                                </span>

                                <p className="text-xs text-gray-500 mt-3">
                                    Last checked: {new Date().toLocaleString()}
                                </p>

                            </div>


                            {/* TRACKING TIMELINE */}

                            <div>

                                <h3 className="font-bold text-gray-900 mb-6">
                                    Order Progress
                                </h3>

                                <OrderTimeline
                                    status={selectedOrder.orderStatus}
                                />

                            </div>


                            {/* ORDERED PRODUCTS */}

                            <div>

                                <h3 className="font-semibold mb-4">
                                    Ordered Products
                                </h3>

                                {selectedOrder.items?.map((item, index) => (

                                    <div
                                        key={index}
                                        className="flex items-center gap-4 mb-4"
                                    >

                                        <img
                                            src={item.image}
                                            alt={item.productName}
                                            className="w-14 h-14 object-cover rounded-lg"
                                        />

                                        <div className="flex-1">

                                            <p className="font-medium">
                                                {item.productName}
                                            </p>

                                            <p className="text-sm text-gray-500">
                                                Quantity: {item.quantity}
                                            </p>

                                        </div>

                                        <p className="font-semibold">
                                            ₹{item.price * item.quantity}
                                        </p>

                                    </div>

                                ))}

                            </div>


                            {/* DELIVERY ADDRESS */}

                            <div>

                                <h3 className="font-semibold flex items-center gap-2 mb-3">

                                    <MapPin
                                        className="text-violet-600"
                                        size={19}
                                    />

                                    Delivery Address

                                </h3>

                                <p className="text-sm text-gray-600 leading-6">

                                    {selectedOrder.shippingAddress?.fullName}

                                    <br />

                                    {selectedOrder.shippingAddress?.phone}

                                    <br />

                                    {selectedOrder.shippingAddress?.street},
                                    {selectedOrder.shippingAddress?.city},
                                    {selectedOrder.shippingAddress?.state}

                                    <br />

                                    {selectedOrder.shippingAddress?.pincode},
                                    {selectedOrder.shippingAddress?.country}

                                </p>

                            </div>


                            {/* PAYMENT INFORMATION */}

                            <div>

                                <h3 className="font-semibold flex items-center gap-2 mb-3">

                                    <CreditCard
                                        className="text-violet-600"
                                        size={19}
                                    />

                                    Payment Information

                                </h3>

                                <p className="text-sm text-gray-600">
                                    Method: {selectedOrder.paymentMethod}
                                </p>

                                <p className="text-sm text-gray-600 mt-1">
                                    Payment Status: {selectedOrder.paymentStatus}
                                </p>

                            </div>


                            {/* PRICE DETAILS */}

                            <div className="bg-violet-50 p-4 rounded-xl space-y-3">

                                <div className="flex justify-between text-sm">

                                    <span>Subtotal</span>

                                    <span>₹{selectedOrder.subtotal}</span>

                                </div>


                                {selectedOrder.discountAmount > 0 && (

                                    <div className="flex justify-between text-sm text-green-700">

                                        <span>
                                            Coupon Discount ({selectedOrder.couponCode})
                                        </span>

                                        <span>
                                            - ₹{selectedOrder.discountAmount}
                                        </span>

                                    </div>

                                )}


                                <div className="flex justify-between text-sm">

                                    <span>Delivery Charge</span>

                                    <span>₹{selectedOrder.deliveryCharge}</span>

                                </div>


                                <div className="border-t border-violet-200 pt-3 flex justify-between font-bold text-lg">

                                    <span>Total</span>

                                    <span className="text-violet-700">
                                        ₹{selectedOrder.totalAmount}
                                    </span>

                                </div>

                            </div>


                            {/* CLOSE BUTTON */}

                            <button
                                onClick={() => setSelectedOrder(null)}
                                className="w-full bg-violet-600 hover:bg-violet-700 text-white py-3 rounded-xl font-semibold"
                            >
                                Close Tracking

                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

};

export default MyOrders;