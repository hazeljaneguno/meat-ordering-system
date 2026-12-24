
import mongoose from "mongoose";

import { model } from "./model.js";


/* ========================================
   ORDER MODEL
======================================== */

const Order = model("Order", {


    /* =====================================
       CUSTOMER INFORMATION
    ===================================== */

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    name: String,

    phone: String,

    address: String,


    /* =====================================
       DELIVERY RIDER ASSIGNMENT
    ===================================== */

    assignedRider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
        index: true
    },

    assignedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    assignedAt: {
        type: Date,
        default: null
    },

    acceptedAt: {
        type: Date,
        default: null
    },


    /* =====================================
       CUSTOMER DELIVERY LOCATION
    ===================================== */

    deliveryLocation: {

        latitude: {
            type: Number,
            min: -85,
            max: 85,
            default: null
        },

        longitude: {
            type: Number,
            min: -180,
            max: 180,
            default: null
        }

    },


    /* =====================================
       LIVE RIDER GPS LOCATION
    ===================================== */

    riderLocation: {

        latitude: {
            type: Number,
            min: -85,
            max: 85,
            default: null
        },

        longitude: {
            type: Number,
            min: -180,
            max: 180,
            default: null
        },

        updatedAt: {
            type: Date,
            default: null
        }

    },


    /* =====================================
       LIVE DELIVERY TRACKING
    ===================================== */

    trackingActive: {
        type: Boolean,
        default: false
    },

    estimatedArrivalAt: {
        type: Date,
        default: null
    },


    /* =====================================
       DELIVERY TIMESTAMPS
    ===================================== */

    outForDeliveryAt: {
        type: Date,
        default: null
    },

    arrivedAt: {
        type: Date,
        default: null
    },

    deliveryProof: {
        photo: { type: String, select: false },
        receivedBy: { type: String, maxlength: 120 },
        note: { type: String, maxlength: 500 },
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        uploadedAt: Date
    },
    deliveredAt: {
        type: Date,
        default: null
    },


    /* =====================================
       DELIVERY INFORMATION
    ===================================== */

    location: String,

    window: String,

    date: String,


    /* =====================================
       ORDERED PRODUCTS
    ===================================== */

    items: [

        {
            product: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product"
            },

            name: String,

            unit: String,

            quantity: Number,

            price: Number
        }

    ],


    /* =====================================
       ORDER TOTAL
    ===================================== */

    total: {
        type: Number,
        required: true,
        min: 0
    },


    /* =====================================
       DELIVERY STATUS
    ===================================== */

    status: {

        type: String,

        enum: [

            "Pending",

            "Confirmed",

            "Preparing",

            "Out for delivery",

            "On the way to your house",

            "Arrived",

            "Delivered"

        ],

        default: "Pending"

    },


    /* =====================================
       PAYMENT METHOD
    ===================================== */

    paymentMethod: {

        type: String,

        enum: [
            "cod",
            "credit"
        ],

        default: "cod"

    },


    /* =====================================
       PAYMENT STATUS
    ===================================== */

    paymentStatus: {

        type: String,

        enum: [

            "Unverified",

            "Unpaid",

            "Partially paid",

            "Paid",

            "Overdue"

        ],

        default: "Unverified"

    },


    /* =====================================
       PAYMENT APPROVAL
    ===================================== */

    creditApproved: {
        type: Boolean,
        default: false
    },


    /* =====================================
       AMOUNT ALREADY PAID
    ===================================== */

    amountPaid: {
        type: Number,
        min: 0,
        default: 0
    },


    /* =====================================
       PAYMENT DUE DATE
    ===================================== */

    paymentDueDate: {
        type: Date,
        default: null
    },


    /* =====================================
       COMPLETED PAYMENT DATE
    ===================================== */

    paidAt: {
        type: Date,
        default: null
    },


    /* =====================================
       PAYMENT HISTORY
    ===================================== */

    paymentHistory: [

        {
            amount: {
                type: Number,
                required: true,
                min: 0.01
            },

            receivedAt: {
                type: Date,
                default: Date.now
            },

            receivedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            },

            note: {
                type: String,
                default: "",
                maxlength: 500
            }
        }

    ],


    /* =====================================
       PAYMENT REMINDERS
    ===================================== */

    sentReminders: {
        type: [String],
        default: []
    },

    lastReminderAt: {
        type: Date,
        default: null
    }

});


export default Order;
