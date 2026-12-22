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


    /* VALIDATE ADMIN CREDENTIALS */

    if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !ADMIN_PASSWORD ||
        ADMIN_PASSWORD.length < 12 ||
        Buffer.byteLength(ADMIN_PASSWORD) > 72
    ) {
        throw new Error(
            "Set valid ADMIN_EMAIL and ADMIN_PASSWORD in environment variables."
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


    /* CREATE ADMIN ACCOUNT */

    if (!existing) {

        await User.create({

            email,

            name: "Administrator",

            role: "admin",

            password: await bcrypt.hash(
                ADMIN_PASSWORD,
                12
            )

        });

        console.log("Admin account created");

        return;

    }


    /* SYNCHRONIZE ADMIN PASSWORD */

const passwordMatches =
    typeof existing.password === "string" &&
    existing.password.length > 0 &&
    await bcrypt.compare(
        ADMIN_PASSWORD,
        existing.password
    );
if (!passwordMatches) {

    await User.updateOne(

        {
            _id: existing._id,
            role: "admin"
        },

        {
            $set: {
                password: await bcrypt.hash(
                    ADMIN_PASSWORD,
                    12
                )
            }
        }

    );

    console.log("Admin password updated");

} else {

    console.log("Admin account ready");

}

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

    if (!MONGODB_URI) {

        throw new Error(
            "Set MONGODB_URI in environment variables."
        );

    }

    await mongoose.connect(MONGODB_URI);

    console.log(
        "MongoDB connected:",
        mongoose.connection.name
    );


    /* INITIALIZE DATABASE INDEXES */

    await Promise.all([

        User.init(),

        Schedule.init()

    ]);


    /* INITIALIZE ADMIN */

    await initializeAdmin();


    /* INITIALIZE DELIVERY SCHEDULES */

    await initializeSchedules();

}