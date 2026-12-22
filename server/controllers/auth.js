import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";

import { wrap, fail } from "../middleware/errors.js";

import User from "../models/User.js";


/* ========================================
   EMAIL VALIDATION
======================================== */

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


/* ========================================
   AUTHENTICATION ROUTES
======================================== */

export default function register(app) {

    /* ====================================
       LOGIN RATE LIMIT
    ==================================== */

    const limit = rateLimit({

        windowMs: 15 * 60 * 1000,

        limit: 30,

        standardHeaders: true,

        legacyHeaders: false,

        message: {
            error: "Too many attempts. Please try again later."
        }

    });


    /* ====================================
       CUSTOMER REGISTRATION
    ==================================== */

    app.post(

        "/api/register",

        limit,

        wrap(async (req, res) => {

            const {
                name,
                email,
                password
            } = req.body || {};


            /* VALIDATE NAME */

            if (
                typeof name !== "string" ||
                !name.trim() ||
                name.length > 120
            ) {

                fail("Enter a valid full name", 400);

            }


            /* VALIDATE EMAIL */

            if (
                typeof email !== "string" ||
                email.length > 254 ||
                !emailPattern.test(email.trim())
            ) {

                fail("Enter a valid email address", 400);

            }


            /* VALIDATE PASSWORD */

            if (
                typeof password !== "string" ||
                password.length < 8 ||
                Buffer.byteLength(password) > 72
            ) {

                fail(
                    "Password must contain at least 8 characters and no more than 72 bytes",
                    400
                );

            }


            const cleanEmail = email
                .trim()
                .toLowerCase();


            /* CHECK EXISTING ACCOUNT */

            const existing = await User.findOne({
                email: cleanEmail
            });

            if (existing) {

                fail("Email is already registered", 409);

            }


            /* HASH PASSWORD */

            const hashedPassword = await bcrypt.hash(
                password,
                12
            );


            /* CREATE CUSTOMER */

            await User.create({

                name: name.trim(),

                email: cleanEmail,

                password: hashedPassword,

                role: "customer"

            });


            res.status(201).json({

                ok: true,

                message: "Account created successfully"

            });

        })

    );


    /* ====================================
       ADMIN AND CUSTOMER LOGIN
    ==================================== */

    app.post(

        "/api/login",

        limit,

        wrap(async (req, res) => {

            const {
                email,
                password
            } = req.body || {};


            /* VALIDATE LOGIN DETAILS */

            if (
                typeof email !== "string" ||
                !emailPattern.test(email.trim()) ||
                email.length > 254 ||
                typeof password !== "string" ||
                !password ||
                Buffer.byteLength(password) > 72
            ) {

                fail("Invalid email or password", 401);

            }


            const cleanEmail = email
                .trim()
                .toLowerCase();


            /* FIND ACCOUNT IN MONGODB */

            const user = await User.findOne({

                email: cleanEmail

            }).select("+password");


            /* CHECK ACCOUNT */

            if (!user) {

                console.warn(
                    "Login rejected: account not found"
                );

                fail("Invalid email or password", 401);

            }


            /* CHECK STORED PASSWORD */

            if (
                typeof user.password !== "string" ||
                !user.password
            ) {

                console.error(
                    "Login rejected: missing password hash"
                );

                fail("Invalid email or password", 401);

            }


            /* VERIFY PASSWORD */

            const passwordMatches = await bcrypt.compare(

                password,

                user.password

            );

            if (!passwordMatches) {

                console.warn(
                    "Login rejected: password mismatch"
                );

                fail("Invalid email or password", 401);

            }


            /* VALIDATE ACCOUNT ROLE */

            if (
                !["admin", "customer"].includes(user.role)
            ) {

                fail("Invalid account role", 403);

            }


            /* CREATE JWT TOKEN */

            const token = jwt.sign(

                {
                    sub: user.id
                },

                process.env.JWT_SECRET,

                {
                    expiresIn: "7d",
                    algorithm: "HS256"
                }

            );


            /* SUCCESSFUL LOGIN */

            console.log(
                `Login successful: ${user.role}`
            );


            res.json({

                token,

                name: user.name,

                role: user.role

            });

        })

    );

}