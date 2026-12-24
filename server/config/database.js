import EmailVerification from "../models/EmailVerification.js";

import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "../models/User.js";
import Schedule from "../models/Schedule.js";


/* =========================================
   INITIALIZE ADMIN ACCOUNT
========================================= */

async function initializeAdmin() {

    const {
        ADMIN_EMAIL,
        ADMIN_PASSWORD
    } = process.env;

    const email = String(ADMIN_EMAIL || "")
        .trim()
        .toLowerCase();


    /* VALIDATE ADMIN EMAIL */

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

        throw new Error(
            "Set a valid ADMIN_EMAIL in environment variables."
        );

    }


    /* FIND EXISTING ACCOUNT */

    const existing = await User.findOne({
        email
    }).select("+password");


    /* PROTECT CUSTOMER ACCOUNTS */

    if (existing && existing.role !== "admin") {

        throw new Error(
            "Admin email belongs to a customer. Choose another email."
        );

    }


/* ========================================
   VERIFY EXISTING ADMIN ACCOUNT
======================================== */

if (existing) {

    if (!existing.password) {

        console.warn(
            "Admin account has no stored password."
        );

    } else if (ADMIN_PASSWORD) {

        const passwordMatches = await bcrypt.compare(
            ADMIN_PASSWORD,
            existing.password
        );

        if (passwordMatches) {

            console.log(
                "Admin account ready - password verified"
            );

        } else {

            console.warn(
                "Admin account exists - password does not match ADMIN_PASSWORD"
            );

        }

    } else {

        console.log("Admin account ready");

    }

    return;

}


    /* VALIDATE PASSWORD FOR NEW ADMIN */

    if (
        !ADMIN_PASSWORD ||
        ADMIN_PASSWORD.length < 12 ||
        Buffer.byteLength(ADMIN_PASSWORD) > 72
    ) {

        throw new Error(
            "Set a valid ADMIN_PASSWORD with at least 12 characters and no more than 72 bytes."
        );

    }


    /* CREATE ADMIN ACCOUNT */

    const hashedPassword = await bcrypt.hash(
        ADMIN_PASSWORD,
        12
    );

    await User.create({

        email,

        name: "Administrator",

        role: "admin",

        password: hashedPassword

    });

    console.log("Admin account created");

}


/* =========================================
   INITIALIZE DELIVERY SCHEDULES
========================================= */

async function initializeSchedules() {

    const count = await Schedule.countDocuments();

    if (count > 0) return;

    await Schedule.insertMany([

        {
            name: "FORMON",
            start: "08:00",
            end: "09:00",
            available: true
        },

        {
            name: "BONGABONG TOWN",
            start: "09:00",
            end: "12:00",
            available: true
        }

    ]);

    console.log("Default delivery schedules created");

}


/* =========================================
   CONNECT MONGODB
========================================= */

export async function connectDatabase() {

    const { MONGODB_URI } = process.env;


    /* VALIDATE DATABASE CONNECTION */

    if (!MONGODB_URI) {

        throw new Error(
            "Set MONGODB_URI in environment variables."
        );

    }


    /* CONNECT TO MONGODB */

    await mongoose.connect(MONGODB_URI);

    console.log(
        "MongoDB connected:",
        mongoose.connection.name
    );


    /* INITIALIZE DATABASE INDEXES */

    await Promise.all([

        User.init(),
        EmailVerification.init(),

        Schedule.init()

    ]);


    /* INITIALIZE ADMIN */

    await initializeAdmin();


    /* INITIALIZE DELIVERY SCHEDULES */

    await initializeSchedules();

}
