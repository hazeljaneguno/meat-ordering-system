
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "../models/User.js";


/* ========================================
   RESET ADMIN PASSWORD
======================================== */

async function resetAdmin() {

    try {

        const {
            MONGODB_URI,
            ADMIN_EMAIL,
            ADMIN_PASSWORD
        } = process.env;


        /* NORMALIZE EMAIL */

        const email = String(ADMIN_EMAIL || "")
            .trim()
            .toLowerCase();


        /* VALIDATE ENVIRONMENT */

        if (!MONGODB_URI) {

            throw new Error("Missing MONGODB_URI");

        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

            throw new Error("Invalid ADMIN_EMAIL");

        }

        if (
            !ADMIN_PASSWORD ||
            ADMIN_PASSWORD.length < 12 ||
            Buffer.byteLength(ADMIN_PASSWORD) > 72
        ) {

            throw new Error(
                "Admin password must contain at least 12 characters and no more than 72 bytes."
            );

        }


        /* CONNECT DATABASE */

        await mongoose.connect(MONGODB_URI);

        console.log(
            "MongoDB connected:",
            mongoose.connection.name
        );


        /* FIND ADMIN ACCOUNT */

        const admin = await User.findOne({
            email,
            role: "admin"
        });

        if (!admin) {

            throw new Error("Admin account not found");

        }


        /* HASH NEW PASSWORD */

        const hashedPassword = await bcrypt.hash(
            ADMIN_PASSWORD,
            12
        );


        /* UPDATE ADMIN PASSWORD */

        const result = await User.updateOne(

            {
                _id: admin._id,
                role: "admin"
            },

            {
                $set: {
                    password: hashedPassword
                }
            }

        );

        if (result.matchedCount !== 1) {

            throw new Error("Admin password update failed");

        }


        /* VERIFY UPDATED PASSWORD */

        const updatedAdmin = await User.findById(
            admin._id
        ).select("+password");

        const verified = updatedAdmin?.password &&
            await bcrypt.compare(
                ADMIN_PASSWORD,
                updatedAdmin.password
            );

        if (!verified) {

            throw new Error("Password verification failed");

        }


        /* SUCCESS */

        console.log("================================");
        console.log("Admin password reset successfully");
        console.log("Password verified");
        console.log("================================");

    } catch (error) {

        console.error("Reset failed:", error.message);

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

    }

}

resetAdmin();
