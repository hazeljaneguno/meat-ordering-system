import express from "express";
import cors from "cors";


/* ========================================
   API ROUTES
======================================== */

import auth from "./routes/auth.js";
import products from "./routes/products.js";
import schedules from "./routes/schedules.js";
import orders from "./routes/orders.js";
import notifications from "./routes/notifications.js";
import push from "./routes/push.js";
import profile from "./routes/profile.js";
import riders from "./routes/riders.js";

/* ========================================
   APPLICATION CONFIGURATION
======================================== */

const app = express();

const E = process.env;

app.set("trust proxy", 1);

app.disable("x-powered-by");


/* ========================================
   JWT CONFIGURATION
======================================== */

if (!E.JWT_SECRET || E.JWT_SECRET.length < 32) {

    throw new Error(
        "Set JWT_SECRET (32+ characters)"
    );

}


/* ========================================
   ALLOWED FRONTEND ORIGINS
======================================== */

const allowedOrigins = (
    E.CLIENT_URL || "http://localhost:5173"
)
    .split(",")
    .map(url => url.trim().replace(/\/+$/, ""))
    .filter(Boolean);


/* ========================================
   CORS CONFIGURATION
======================================== */

app.use(cors({

    origin(origin, callback) {

        // Allow requests without browser origin
        if (!origin) {

            return callback(null, true);

        }

        // Allow configured frontend URLs
        if (allowedOrigins.includes(origin)) {

            return callback(null, true);

        }

        // Reject unauthorized origins
        const error = new Error(
            "Origin not allowed by CORS"
        );

        error.status = 403;

        return callback(error);

    },

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],

    optionsSuccessStatus: 204

}));

console.log("Allowed origins:", allowedOrigins);


/* ========================================
   REQUEST BODY CONFIGURATION
======================================== */

app.patch("/api/admin/orders/:id/status", express.json({ limit: "1mb" }));

app.use(express.json({

    limit: "100kb"

}));


/* ========================================
   HEALTH CHECK
======================================== */

app.get("/health", (req, res) => {

    res.json({
        ok: true
    });

});


/* ========================================
   REGISTER API ROUTES
======================================== */

app.use(auth);

app.use(products);

app.use(schedules);

app.use(orders);

app.use(notifications);

app.use(push);

app.use(profile);
app.use(riders);

/* ========================================
   NOT FOUND HANDLER
======================================== */

app.use((req, res) => {

    res.status(404).json({

        error: "API endpoint not found"

    });

});


/* ========================================
   GLOBAL ERROR HANDLER
======================================== */

app.use((error, req, res, next) => {

    console.error(error.message);

    if (res.headersSent) {
        return next(error);
    }

    const status = error.status || (

        error.code === 11000 ||
        error.name === "ValidationError" ||
        error.name === "CastError"

            ? 400
            : 500

    );

    let message = "Request failed";

    if (error.status && status < 500) {

        message = error.message;

    } else if (error.code === 11000) {

        message = "Already exists";

    } else if (error.name === "ValidationError") {

        message = "Invalid data";

    } else if (error.name === "CastError") {

        message = "Invalid record ID";

    }

    res.status(status).json({

        error: message

    });

});


/* ========================================
   EXPORT APPLICATION
======================================== */

export default app;