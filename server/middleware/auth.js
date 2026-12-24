
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../models/User.js";

import { wrap } from "./errors.js";


/* ========================================
   AUTHENTICATION MIDDLEWARE
======================================== */

export const auth = wrap(async (req, res, next) => {

    const authorization =
        req.headers.authorization || "";

    const [scheme, token] =
        authorization.trim().split(/\s+/);


    /* CHECK AUTHORIZATION TOKEN */

    if (scheme !== "Bearer" || !token) {

        return res.status(401).json({

            error: "Please sign in"

        });

    }


    /* VERIFY JWT TOKEN */

    let payload;

    try {

        payload = jwt.verify(

            token,

            process.env.JWT_SECRET,

            {
                algorithms: ["HS256"]
            }

        );

    } catch {

        return res.status(401).json({

            error: "Session expired. Please sign in again."

        });

    }


    /* VALIDATE ACCOUNT ID */

    if (
        !payload?.sub ||
        !mongoose.isObjectIdOrHexString(payload.sub)
    ) {

        return res.status(401).json({

            error: "Invalid account session"

        });

    }


    /* FIND CURRENT ACCOUNT */

    const user = await User.findById(
        payload.sub
    );


    /* CHECK ACCOUNT */

    if (!user) {

        return res.status(401).json({

            error: "Account not found"

        });

    }


    /* PROTECT DISABLED RIDER ACCOUNTS */

    if (
        user.role === "rider" &&
        user.riderDisabled
    ) {

        return res.status(403).json({

            error: "Your delivery rider account is disabled. Contact the administrator."

        });

    }


    /* VALIDATE ACCOUNT ROLE */

    if (
        !["admin", "customer", "rider"]
            .includes(user.role)
    ) {

        return res.status(403).json({

            error: "Invalid account role"

        });

    }


    /* ATTACH AUTHENTICATED USER */

    req.user = user;

    next();

});


/* ========================================
   ADMIN AUTHORIZATION
======================================== */

export const admin = (req, res, next) => {

    if (req.user?.role !== "admin") {

        return res.status(403).json({

            error: "Administrator access required"

        });

    }

    next();

};


/* ========================================
   DELIVERY RIDER AUTHORIZATION
======================================== */

export const rider = (req, res, next) => {

    if (req.user?.role !== "rider") {

        return res.status(403).json({

            error: "Delivery rider access required"

        });

    }

    if (req.user.riderDisabled) {

        return res.status(403).json({

            error: "Delivery rider account is disabled"

        });

    }

    next();

};


/* ========================================
   CUSTOMER AUTHORIZATION
======================================== */

export const customer = (req, res, next) => {

    if (req.user?.role !== "customer") {

        return res.status(403).json({

            error: "Customer account required"

        });

    }

    next();

};


/* ========================================
   ADMIN OR DELIVERY RIDER AUTHORIZATION
======================================== */

export const adminOrRider = (req, res, next) => {

    const user = req.user;

    if (
        !user ||
        !["admin", "rider"].includes(user.role)
    ) {

        return res.status(403).json({

            error: "Administrator or delivery rider access required"

        });

    }

    if (
        user.role === "rider" &&
        user.riderDisabled
    ) {

        return res.status(403).json({

            error: "Delivery rider account is disabled"

        });

    }

    next();

};
