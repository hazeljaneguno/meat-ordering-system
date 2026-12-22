/* =========================================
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