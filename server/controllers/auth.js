import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";

import { OAuth2Client } from "google-auth-library";

import { auth } from "../middleware/auth.js";
import { wrap, fail } from "../middleware/errors.js";

import User from "../models/User.js";
import { sendVerification, verifyCode } from "../services/emailVerification.js";


/* ========================================
   GOOGLE CONFIGURATION
======================================== */

const googleClient = new OAuth2Client();

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


/* ========================================
   CREATE LOGIN SESSION
======================================== */

function createSession(user) {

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

    return {

        token,

        id: user.id,

        name: user.name,

        email: user.email,

        role: user.role,

        photo: user.photo || "",

        googleLinked: Boolean(user.googleId),
        emailVerified: user.emailVerified === true

    };

}


/* ========================================
   VERIFY GOOGLE ACCOUNT
======================================== */

async function verifyGoogle(credential) {

    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId) {

        fail("Google Sign-In is not configured", 503);

    }

    if (
        typeof credential !== "string" ||
        !credential ||
        credential.length > 20000
    ) {

        fail("Invalid Google credential", 400);

    }

    let payload;

    try {

        const ticket = await googleClient.verifyIdToken({

            idToken: credential,

            audience: clientId

        });

        payload = ticket.getPayload();

    } catch {

        fail("Google authentication failed", 401);

    }

    if (
        !payload?.sub ||
        !payload.email ||
        payload.email_verified !== true
    ) {

        fail("Google account email is not verified", 401);

    }

    return {

        googleId: payload.sub,

        email: payload.email.trim().toLowerCase(),

        name: String(payload.name || "Customer")
            .trim()
            .slice(0, 120),

        photo: payload.picture || ""

    };

}


/* ========================================
   REGISTER AUTHENTICATION ROUTES
======================================== */

export default function register(app) {

    const limit = rateLimit({

        windowMs: 15 * 60 * 1000,

        limit: 30,

        standardHeaders: true,

        legacyHeaders: false,

        message: {
            error: "Too many attempts. Please try again later."
        }

    });


    app.post('/api/email/verification/send', auth, limit, wrap(async(req,res)=>{
        if(req.user.role !== 'customer') fail('Customer account required',403);
        await sendVerification(req.user);
        res.json({ok:true});
    }));
    app.post('/api/email/verification/confirm', auth, limit, wrap(async(req,res)=>{
        await verifyCode(req.user,req.body?.code);
        const user=await User.findById(req.user.id);
        res.json(createSession(user));
    }));

    /* =====================================
       NORMAL CUSTOMER REGISTRATION
    ===================================== */

    app.post(

        "/api/register",

        limit,

        wrap(async (req, res) => {

            const {
                name,
                email,
                password
            } = req.body || {};

            if (
                typeof name !== "string" ||
                !name.trim() ||
                name.length > 120
            ) {

                fail("Enter a valid full name", 400);

            }

            if (
                typeof email !== "string" ||
                email.length > 254 ||
                !emailPattern.test(email.trim())
            ) {

                fail("Enter a valid email address", 400);

            }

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

            const cleanEmail =
                email.trim().toLowerCase();

            const existing = await User.findOne({

                email: cleanEmail

            });

            if (existing) {

                fail("Email is already registered", 409);

            }

            const created = await User.create({

                name: name.trim(),

                email: cleanEmail,

                password: await bcrypt.hash(password, 12),

                role: "customer"

            });

            let verificationSent = false;
            try { await sendVerification(created); verificationSent = true; } catch { /* Account remains usable; retry after sign-in. */ }
            res.status(201).json({
                verificationSent,

                ok: true,

                message: "Account created successfully"

            });

        })

    );



/* =====================================
   NORMAL EMAIL AND PASSWORD LOGIN
===================================== */

app.post(

    "/api/login",

    limit,

    wrap(async (req, res) => {

        const {
            email,
            password
        } = req.body || {};


        /* VALIDATE CREDENTIALS */

        if (

            typeof email !== "string" ||

            email.trim().length > 254 ||

            !emailPattern.test(email.trim()) ||

            typeof password !== "string" ||

            !password ||

            Buffer.byteLength(password) > 72

        ) {

            fail("Invalid email or password", 401);

        }


        /* NORMALIZE EMAIL */

        const cleanEmail = email
            .trim()
            .toLowerCase();


        /* FIND ACCOUNT */

        const user = await User.findOne({

            email: cleanEmail

        }).select("+password");


        /* CHECK ACCOUNT */

        if (!user) {

            console.warn("[LOGIN] Account not found");

            fail("Invalid email or password", 401);

        }


        /* CHECK STORED PASSWORD */

        if (

            typeof user.password !== "string" ||

            !user.password

        ) {

            fail("Invalid email or password", 401);

        }


        /* VERIFY PASSWORD */

        const passwordMatches = await bcrypt.compare(

            password,

            user.password

        );

        if (!passwordMatches) {

            console.warn("[LOGIN] Password mismatch");

            fail("Invalid email or password", 401);

        }


        /* VALIDATE ACCOUNT ROLE */

        if (

            !["admin", "customer", "rider"]
                .includes(user.role)

        ) {

            fail("Invalid account role", 403);

        }


        /* PROTECT DISABLED RIDER ACCOUNTS */

        if (

            user.role === "rider" &&

            user.riderDisabled

        ) {

            fail(

                "Your delivery rider account is disabled. Contact the administrator.",

                403

            );

        }


        /* CREATE LOGIN SESSION */

        const session = createSession(user);

        console.log(

            "[LOGIN] Successful:",

            user.role

        );

        res.set("Cache-Control", "no-store");

        res.status(200).json(session);

    })

);



    /* =====================================
       GOOGLE SIGN-IN
    ===================================== */

    app.post(

        "/api/google",

        limit,

        wrap(async (req, res) => {

            const google = await verifyGoogle(
                req.body?.credential
            );


            /* FIND LINKED GOOGLE ACCOUNT */

            let user = await User.findOne({

                googleId: google.googleId

            });

            if (user) {

                if (user.role !== "customer") {

                    fail(
                        "Administrators and riders must use email and password",
                        403
                    );

                }

                res.json(createSession(user));

                return;

            }


            /* CHECK EXISTING EMAIL ACCOUNT */

            const existing = await User.findOne({

                email: google.email

            });

            if (existing) {

                if (existing.role !== "customer") {

                    fail(
                        "Administrators and riders must use email and password",
                        403
                    );

                }

                fail(
                    "This email already has an account. Sign in with your shop password first, then link Google.",
                    409
                );

            }


            /* CREATE NEW GOOGLE CUSTOMER */

            user = await User.create({

                name: google.name,

                email: google.email,

                googleId: google.googleId,

                photo: google.photo,

                emailVerified: true,

                role: "customer"

            });

            res.json(createSession(user));

        })

    );


    /* =====================================
       LINK EXISTING CUSTOMER TO GOOGLE
    ===================================== */

    app.post(

        "/api/google/link",

        auth,

        limit,

        wrap(async (req, res) => {

            if (req.user.role !== "customer") {

                fail("Customer account required", 403);

            }

            const google = await verifyGoogle(
                req.body?.credential
            );

            if (req.user.email !== google.email) {

                fail(
                    "Google email must match your existing account",
                    400
                );

            }

            if (
                req.user.googleId &&
                req.user.googleId !== google.googleId
            ) {

                fail(
                    "Another Google account is already linked",
                    409
                );

            }

            const existing = await User.findOne({

                googleId: google.googleId,

                _id: {
                    $ne: req.user._id
                }

            });

            if (existing) {

                fail(
                    "Google account is already linked",
                    409
                );

            }

            const user = await User.findOneAndUpdate(

                {
                    _id: req.user._id,
                    role: "customer",

                    $or: [
                        { googleId: { $exists: false } },
                        { googleId: google.googleId }
                    ]
                },

                {
                    $set: {

                        googleId: google.googleId,

                        photo: google.photo,

                        emailVerified: true

                    }
                },

                {
                    returnDocument: "after",
                    runValidators: true
                }

            );

            if (!user) {

                fail("Unable to link Google account", 409);

            }

            res.json(createSession(user));

        })

    );

}