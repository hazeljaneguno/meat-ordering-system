import jwt from "jsonwebtoken";

import User from "../models/User.js";

import { wrap } from "./errors.js";


/* ========================================
   AUTHENTICATION MIDDLEWARE
======================================== */

export const auth = wrap(async (req, res, next) => {

    const authorization =
        req.headers.authorization || "";

    const [scheme, token] = authorization.split(" ");

    if (scheme !== "Bearer" || !token) {

        return res.status(401).json({

            error: "Please sign in"

        });

    }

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

    const user = await User.findById(payload.sub);

    if (!user || (user.role === "rider" && user.riderDisabled)) {

        return res.status(401).json({

            error: "Account not found"

        });

    }

    req.user = user;

    next();

});


/* ========================================
   ADMIN AUTHORIZATION
======================================== */

export const admin = (req, res, next) => {

    if (req.user?.role !== "admin") {

        return res.status(403).json({

            error: "Admin only"

        });

    }

    next();

};