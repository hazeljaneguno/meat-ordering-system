/* ========================================
   CURRENCY FORMAT
========================================= */

export const money = (value) => {

    const amount = Number(value);

    return new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(
        Number.isFinite(amount) ? amount : 0
    );

};


/* =========================================
   ORDER AND DELIVERY STATUS
========================================= */

export const stages = [

    "Pending",
    "Confirmed",
    "Preparing",
    "Out for delivery",
    "On the way to your house",
    "Arrived",
    "Delivered"

];


/* =========================================
   ORDER STATUS DISPLAY NAMES
========================================= */

export const STATUS_LABELS = {

    "Pending": "Pending",

    "Confirmed": "Confirmed",

    "Preparing": "Preparing",

    "Out for delivery": "Out for delivery",

    "On the way to your house": "Arriving soon",

    "Arrived": "Arrived",

    "Delivered": "Delivered",

    "Cancelled": "Cancelled"

};


/* =========================================
   ORDER STATUS INFORMATION
========================================= */

export const STATUS_INFO = {

    "Pending": {
        icon: "🕒",
        color: "#92400e",
        background: "#fef3c7",
        description: "Waiting for order confirmation."
    },

    "Confirmed": {
        icon: "✓",
        color: "#1d4ed8",
        background: "#dbeafe",
        description: "Your order has been confirmed."
    },

    "Preparing": {
        icon: "📦",
        color: "#c2410c",
        background: "#ffedd5",
        description: "Your meat products are being prepared."
    },

    "Out for delivery": {
        icon: "🚚",
        color: "#6d28d9",
        background: "#ede9fe",
        description: "Your order is on its way."
    },

    "On the way to your house": {
        icon: "📍",
        color: "#0e7490",
        background: "#cffafe",
        description: "Your delivery is approaching. Please prepare to receive your order."
    },

    "Arrived": {
        icon: "📍",
        color: "#047857",
        background: "#d1fae5",
        description: "Your delivery has arrived at your location."
    },

    "Delivered": {
        icon: "✓",
        color: "#15803d",
        background: "#dcfce7",
        description: "Your order has been successfully delivered."
    },

    "Cancelled": {
        icon: "×",
        color: "#b91c1c",
        background: "#fee2e2",
        description: "This order has been cancelled."
    }

};


/* =========================================
   GET ORDER STATUS LABEL
========================================= */

export function getStatusLabel(status) {

    return STATUS_LABELS[status] || status || "Unknown";

}


/* =========================================
   GET ORDER STATUS INFORMATION
========================================= */

export function getStatusInfo(status) {

    return STATUS_INFO[status] || {

        icon: "•",
        color: "#555555",
        background: "#f3f4f6",
        description: "Order status update."

    };

}


/* =========================================
   PAYMENT STATUSES
========================================= */

export const PAYMENT_STATUSES = [

    "Unverified",
    "Unpaid",
    "Partially paid",
    "Overdue",
    "Paid"

];


/* =========================================
   DEFAULT PRODUCT FORM
========================================= */

export const blank = {

    name: "",
    category: "",
    price: "",
    unit: "kg",
    stock: "",
    available: true

};


/* =========================================
   PRODUCT UNITS
========================================= */

export const units = [

    { value: "kg", label: "Kilogram", step: 0.25 },

    { value: "piece", label: "Piece", step: 1 },

    { value: "pack", label: "Pack", step: 1 },

    { value: "tray", label: "Tray", step: 1 }

];


/* =========================================
   DEFAULT DELIVERY SCHEDULE
========================================= */

export const defaultSchedule = {

    name: "",
    start: "08:00",
    end: "09:00",
    available: true

};


/* =========================================
   INVENTORY CONFIGURATION
========================================= */

export const LOW_STOCK_LIMIT = 5;


/* =========================================
   AUTOMATIC REFRESH INTERVAL
========================================= */

export const REFRESH_INTERVAL = 10000;


/* =========================================
   TIME ZONE
========================================= */

export const TIME_ZONE = "Asia/Manila";