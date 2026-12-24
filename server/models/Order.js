import mongoose from "mongoose";

import { model } from "./model.js";


/* =========================================
   ORDER MODEL
========================================= */

const Order = model("Order", {

    /* =====================================
       CUSTOMER INFORMATION
    ===================================== */

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    assignedRider: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    assignedAt: Date,
    acceptedAt: Date,
    name: String,

    phone: String,

    address: String,
    deliveryLocation: { latitude: Number, longitude: Number },
    riderLocation: { latitude: Number, longitude: Number, updatedAt: Date },
    trackingActive: { type: Boolean, default: false },
    estimatedArrivalAt: Date,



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
       ACTUAL DELIVERY DATE
    ===================================== */

    deliveredAt: {
        type: Date,
        default: null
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