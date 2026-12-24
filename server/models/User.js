
import mongoose from "mongoose";

import { model } from "./model.js";


/* ========================================
   USER MODEL
======================================== */

const User = model("User", {


    /* =====================================
       ACCOUNT INFORMATION
    ===================================== */

    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 254
    },

    password: {
        type: String,
        select: false,

        required: function () {

            return (

                this.role === "admin" ||

                this.role === "rider" ||

                !this.googleId

            );

        }
    },


    /* =====================================
       ACCOUNT ROLE
    ===================================== */

    role: {
        type: String,

        enum: [
            "admin",
            "customer",
            "rider"
        ],

        default: "customer"
    },


    /* =====================================
       DELIVERY RIDER ACCOUNT STATUS
    ===================================== */

    riderDisabled: {
        type: Boolean,
        default: false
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

        deliveryLocation: {

            latitude: {
                type: Number,
                min: -85,
                max: 85
            },

            longitude: {
                type: Number,
                min: -180,
                max: 180
            }

        },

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
