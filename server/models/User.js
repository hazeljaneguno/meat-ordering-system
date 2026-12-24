import mongoose from "mongoose";

import { model } from "./model.js";


/* ========================================
   USER MODEL
======================================== */

const User = model("User", {

    /* =====================================
       ACCOUNT INFORMATION
    ===================================== */

    riderDisabled: { type: Boolean, default: false },
    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        select: false,
        required: function () {
            return this.role === "admin" || !this.googleId;
        }
    },


    /* =====================================
       GOOGLE ACCOUNT
    ===================================== */

    googleId: {
        type: String,
        unique: true,
        sparse: true
    },

    photo: {
        type: String,
        default: ""
    },

    emailVerified: {
        type: Boolean,
        default: false
    },


    /* =====================================
       ACCOUNT ROLE
    ===================================== */

    role: {
        type: String,
        enum: ["admin", "customer", "rider"],
        default: "customer"
    },


    /* =====================================
       NOTIFICATION PREFERENCES
    ===================================== */

    notifications: {

        email: {
            type: Boolean,
            default: true
        },

        push: {
            type: Boolean,
            default: true
        },

        orderUpdates: {
            type: Boolean,
            default: true
        },

        deliveryUpdates: {
            type: Boolean,
            default: true
        },

        paymentReminders: {
            type: Boolean,
            default: true
        }

    },


    /* =====================================
       SAVED DELIVERY INFORMATION
    ===================================== */

    delivery: {
        deliveryLocation: { latitude: Number, longitude: Number },


        phone: {
            type: String,
            trim: true,
            default: ""
        },

        address: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },

        schedule: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Schedule",
            default: null
        },

        updatedAt: {
            type: Date,
            default: null
        }

    }

});


export default User;