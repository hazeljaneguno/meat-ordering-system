import mongoose from "mongoose";

import { model } from "./model.js";


/* =========================================
   USER MODEL
========================================= */

const User = model("User", {

    /* ACCOUNT INFORMATION */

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
        required: true,
        select: false
    },

    role: {
        type: String,
        enum: ["admin", "customer"],
        default: "customer"
    },


    /* =====================================
       SAVED DELIVERY INFORMATION
    ===================================== */

    delivery: {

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