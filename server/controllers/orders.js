
import mongoose from "mongoose";

import {
    point,
    eta,
    activeStatuses
} from "../services/tracking.js";


/* =========================================
   MIDDLEWARE
========================================= */

import {
    auth,
    admin,
    adminOrRider
} from "../middleware/auth.js";

import {
    wrap,
    fail
} from "../middleware/errors.js";


/* =========================================
   NOTIFICATION SERVICES
========================================= */

import {
    push,
    pushReady
} from "../services/push.js";

import { sendEmail } from "../services/email.js";


/* =========================================
   DATABASE MODELS
========================================= */

import Product from "../models/Product.js";
import Schedule from "../models/Schedule.js";
import Order from "../models/Order.js";
import Notification from "../models/Notification.js";
import Subscription from "../models/Subscription.js";
import User from "../models/User.js";


/* =========================================
   DELIVERY AND PAYMENT SERVICES
========================================= */

import {
    sunday,
    paymentDueDate,
    formatDate
} from "../services/deliverySchedule.js";


/* =========================================
   DELIVERY STATUS
========================================= */

const stages = [

    "Pending",
    "Confirmed",
    "Preparing",
    "Out for delivery",
    "On the way to your house",
    "Arrived",
    "Delivered"

];

const riderStatuses = [

    "Out for delivery",
    "On the way to your house",
    "Arrived",
    "Delivered"

];

const pinStatuses = [

    "Pending",
    "Confirmed",
    "Preparing"

];

const trackingFields =

    "status deliveryLocation riderLocation " +
    "trackingActive estimatedArrivalAt";


/* =========================================
   NOTIFICATION MESSAGES
========================================= */

const messages = {

    Pending:
        "Your order has been successfully placed.",

    Confirmed:
        "Your order has been confirmed for Sunday delivery.",

    Preparing:
        "We are preparing your meat products.",

    "Out for delivery":
        "Your order is out for delivery.",

    "On the way to your house":
        "We are heading to your house. Please be ready.",

    Arrived:
        "We have arrived at your delivery location.",

    Delivered:
        "Your order has been delivered. Thank you for ordering!"

};


/* =========================================
   VALIDATION UTILITIES
========================================= */

function validId(id) {

    return mongoose.isObjectIdOrHexString(id);

}

function requireId(id) {

    if (!validId(id)) {

        fail("Invalid record ID", 400);

    }

}

function validPoint(value) {

    return (

        Number.isFinite(value?.latitude) &&

        Number.isFinite(value?.longitude) &&

        Math.abs(value.latitude) <= 85 &&

        Math.abs(value.longitude) <= 180

    );

}

function validateMinutes(value) {

    const minutes = Number(value);

    if (

        !Number.isInteger(minutes) ||

        minutes < 1 ||

        minutes > 360

    ) {

        fail(
            "Estimated minutes must be between 1 and 360",
            400
        );

    }

    return minutes;

}


/* =========================================
   PAYMENT UTILITIES
========================================= */

function cents(value) {

    return Math.round(Number(value) * 100);

}

function money(value) {

    return new Intl.NumberFormat("en-PH", {

        style: "currency",

        currency: "PHP"

    }).format(value);

}


/* =========================================
   SAFE TRACKING RESPONSE
========================================= */

function safeTracking(order) {

    const data = typeof order.toObject === "function"

        ? order.toObject()

        : { ...order };

    if (

        !data.trackingActive ||

        !activeStatuses.includes(data.status)

    ) {

        data.trackingActive = false;

        data.riderLocation = null;

    }

    if (data.deliveryProof) delete data.deliveryProof.photo;
    return data;

}


/* =========================================
   SEND PUSH NOTIFICATION
========================================= */

async function sendPushNotification(userId, message) {

    if (!pushReady) return;

    try {

        const subscriptions = await Subscription.find({

            user: userId

        });

        await Promise.allSettled(

            subscriptions.map(async subscription => {

                try {

                    await push.sendNotification(

                        {

                            endpoint: subscription.endpoint,

                            keys: subscription.keys

                        },

                        JSON.stringify({

                            title: "Fresh Meat Shop",

                            body: message

                        }),

                        {

                            timeout: 10000

                        }

                    );

                } catch (error) {

                    if (

                        [404, 410].includes(
                            error.statusCode
                        )

                    ) {

                        await subscription.deleteOne();

                    } else {

                        console.warn(

                            "Push notification failed:",

                            error.statusCode || error.name

                        );

                    }

                }

            })

        );

    } catch (error) {

        console.warn(

            "Unable to send push notifications:",

            error.name

        );

    }

}


/* =========================================
   SEND CUSTOMER NOTIFICATIONS
========================================= */

async function notifyCustomer(
    order,
    subject,
    message,
    category = "deliveryUpdates"
) {

    const orderNumber = String(order._id)

        .slice(-8)

        .toUpperCase();

    const startedAt = Date.now();

    const [emailResult, pushResult] =

        await Promise.allSettled([

            sendEmail(

                order.user,

                `Order #${orderNumber} — ${subject}`,

                message,

                category

            ),

            sendPushNotification(

                order.user,

                message

            )

        ]);

    console.log("Notification results:", {

        order: String(order._id),

        emailAccepted:

            emailResult.status === "fulfilled" &&

            emailResult.value === true,

        pushTaskCompleted:

            pushResult.status === "fulfilled",

        duration: `${Date.now() - startedAt}ms`

    });

}


/* =========================================
   CONFIRM DELIVERY AND PAYMENT
========================================= */

function confirmDelivery(order, body, staffId) {

    const confirmation = body.paymentConfirmation;

    if (

        !["paid", "cod", "credit"]
            .includes(confirmation)

    ) {

        fail(

            "Confirm whether the customer has paid or will pay later.",

            400

        );

    }


    /* VALIDATE PAYMENT RECORD */

    const totalCents = cents(order.total);

    const paidCents = cents(
        order.amountPaid || 0
    );

    if (

        !Number.isSafeInteger(totalCents) ||

        !Number.isSafeInteger(paidCents) ||

        totalCents < 0 ||

        paidCents < 0 ||

        paidCents > totalCents

    ) {

        fail("Invalid existing payment record", 409);

    }

    const now = new Date();

    const remainingCents = totalCents - paidCents;

    order.deliveredAt = now;


    /* =====================================
       FULLY PAID
    ===================================== */

    if (confirmation === "paid") {

        if (remainingCents > 0) {

            order.paymentHistory.push({

                amount: remainingCents / 100,

                receivedAt: now,

                receivedBy: staffId,

                note: "Payment confirmed upon delivery"

            });

        }

        order.amountPaid = totalCents / 100;

        order.paymentStatus = "Paid";

        order.paidAt = order.paidAt || now;

        order.paymentMethod =
            order.paymentMethod || "cod";

        order.paymentDueDate = paymentDueDate(

            now,

            order.paymentMethod

        );

        return (

            "Your order has been successfully delivered. " +

            `Your payment of ${money(order.total)} ` +

            "is fully settled. Thank you for ordering!"

        );

    }


    /* PROTECT FULLY PAID ORDERS */

    if (remainingCents <= 0) {

        fail(

            "This order is already fully paid. Select Fully paid.",

            409

        );

    }


    /* =====================================
       UNPAID OR CREDIT PAYMENT
    ===================================== */

    order.paymentMethod = confirmation;

    order.creditApproved =
        confirmation === "credit";

    order.paymentStatus =

        paidCents > 0

            ? "Partially paid"

            : "Unpaid";

    order.paidAt = null;

    order.paymentDueDate = paymentDueDate(

        now,

        order.paymentMethod

    );

    order.sentReminders = [];

    order.lastReminderAt = null;

    const balance = remainingCents / 100;

    const dueDate = formatDate(
        order.paymentDueDate
    );

    if (confirmation === "credit") {

        return (

            "Your order has been successfully delivered. " +

            `Outstanding balance: ${money(balance)}. ` +

            "Your one-week payment arrangement has been approved. " +

            `Payment due: ${dueDate}. ` +

            "Please prepare your payment before the deadline."

        );

    }

    return (

        "Your order has been successfully delivered. " +

        `Outstanding balance: ${money(balance)}. ` +

        `Your payment is due today, ${dueDate}.`

    );

}


/* =========================================
   REGISTER ORDER ROUTES
========================================= */

export default function register(app) {


    /* =====================================
       GET LIVE DELIVERY TRACKING
    ===================================== */

    app.get("/api/orders/:id/proof", auth, wrap(async (req, res) => {
        requireId(req.params.id);
        const query = { _id: req.params.id, status: "Delivered" };
        if (req.user.role === "rider") query.assignedRider = req.user.id;
        else if (req.user.role !== "admin") query.user = req.user.id;
        const order = await Order.findOne(query).select("+deliveryProof.photo").lean();
        if (!order?.deliveryProof?.photo) fail("Delivery proof not available", 404);
        res.set("Cache-Control", "private, no-store");
        res.json({ photo: order.deliveryProof.photo, receivedBy: order.deliveryProof.receivedBy, note: order.deliveryProof.note, uploadedAt: order.deliveryProof.uploadedAt });
    }));

    app.get(

        "/api/orders/:id/tracking",

        auth,

        wrap(async (req, res) => {

            requireId(req.params.id);

            const query = {

                _id: req.params.id

            };


            /* ASSIGNED RIDER ONLY */

            if (req.user.role === "rider") {

                query.assignedRider = req.user.id;

                query.status = {

                    $in: [

                        ...pinStatuses,

                        ...activeStatuses,

                        "Arrived"

                    ]

                };

            }


            /* CUSTOMER OWN ORDERS ONLY */

            else if (req.user.role !== "admin") {

                query.user = req.user.id;

            }


            const order = await Order.findOne(query)

                .select(trackingFields)

                .lean();

            if (!order) {

                fail("Order not found", 404);

            }

            res.set("Cache-Control", "no-store");

            res.json(
                safeTracking(order)
            );

        })

    );


    /* =====================================
       ADD MISSING CUSTOMER LOCATION
    ===================================== */

    app.patch(

        "/api/orders/:id/location",

        auth,

        wrap(async (req, res) => {

            requireId(req.params.id);

            if (

                !["admin", "customer"]
                    .includes(req.user.role)

            ) {

                fail(
                    "Customer or administrator access required",
                    403
                );

            }

            const location = point(
                req.body?.deliveryLocation
            );

            if (!validPoint(location)) {

                fail("Select a valid delivery location", 400);

            }

            const isAdmin =
                req.user.role === "admin";

            const query = {

                _id: req.params.id

            };

            if (!isAdmin) {

                query.user = req.user.id;

            }

            const allowed = isAdmin

                ? [
                    ...pinStatuses,
                    ...activeStatuses
                ]

                : pinStatuses;

            const existing = await Order.findOne(query)

                .select("status deliveryLocation");

            if (!existing) {

                fail("Order not found", 404);

            }

            if (!allowed.includes(existing.status)) {

                fail(

                    "Contact the shop to add a location at this delivery stage",

                    409

                );

            }

            if (validPoint(existing.deliveryLocation)) {

                fail("A delivery location is already saved", 409);

            }


            /* SAVE MISSING LOCATION ONLY */

            const updated = await Order.findOneAndUpdate(

                {

                    ...query,

                    status: {
                        $in: allowed
                    },

                    $or: [

                        {
                            "deliveryLocation.latitude": null
                        },

                        {
                            "deliveryLocation.longitude": null
                        },

                        {
                            "deliveryLocation.latitude": {
                                $lt: -85
                            }
                        },

                        {
                            "deliveryLocation.latitude": {
                                $gt: 85
                            }
                        },

                        {
                            "deliveryLocation.longitude": {
                                $lt: -180
                            }
                        },

                        {
                            "deliveryLocation.longitude": {
                                $gt: 180
                            }
                        }

                    ]

                },

                {

                    $set: {

                        deliveryLocation: location

                    }

                },

                {

                    returnDocument: "after",

                    runValidators: true

                }

            ).select(trackingFields);

            if (!updated) {

                fail(

                    "Location already saved or order status changed",

                    409

                );

            }

            res.set("Cache-Control", "no-store");

            res.json(
                safeTracking(updated)
            );

        })

    );


    /* =====================================
       ADMIN OR RIDER: UPDATE GPS
    ===================================== */

    app.patch(

        "/api/admin/orders/:id/tracking",

        auth,

        adminOrRider,

        wrap(async (req, res) => {

            requireId(req.params.id);

            const body = req.body || {};

            const changes = {};


            /* STOP GPS TRACKING */

            if (body.active === false) {

                changes.trackingActive = false;

                changes.riderLocation = null;

            }


            /* UPDATE LIVE GPS */

            else if (body.location != null) {

                const location = point(body.location);

                if (!validPoint(location)) {

                    fail("Invalid GPS coordinates", 400);

                }

                changes.riderLocation = {

                    latitude: location.latitude,

                    longitude: location.longitude,

                    updatedAt: new Date()

                };

                changes.trackingActive = true;

            }


            /* UPDATE ESTIMATED ARRIVAL */

            if (body.minutes != null) {

                changes.estimatedArrivalAt = eta(

                    validateMinutes(body.minutes)

                );

            }

            if (!Object.keys(changes).length) {

                fail("No tracking update provided", 400);

            }


            /* CHECK ACTIVE DELIVERY */

            const query = {

                _id: req.params.id,

                status: {
                    $in: activeStatuses
                }

            };


            if (req.user.role === "admin") {
                query.assignedRider = null;
            }

            /* RIDER MUST BE ASSIGNED AND ACCEPTED */

            if (req.user.role === "rider") {

                query.assignedRider = req.user.id;

                query.acceptedAt = {

                    $exists: true,

                    $ne: null

                };

            }


            /* SAVE TRACKING */

            const order = await Order.findOneAndUpdate(

                query,

                {
                    $set: changes
                },

                {

                    returnDocument: "after",

                    runValidators: true

                }

            ).select(trackingFields);

            if (!order) {

                fail(

                    "Delivery unavailable or not assigned to you",

                    409

                );

            }

            res.set("Cache-Control", "no-store");

            res.json(
                safeTracking(order)
            );

        })

    );


    /* =====================================
       CUSTOMER: PLACE ORDER
    ===================================== */

    app.post(

        "/api/orders",

        auth,

        wrap(async (req, res) => {

            const body = req.body || {};


            /* CUSTOMER ACCOUNT REQUIRED */

            if (req.user.role !== "customer") {

                fail("Customer account required", 403);

            }


            /* VALIDATE ADDRESS */

            if (

                typeof body.address !== "string" ||

                !body.address.trim() ||

                body.address.length > 1000

            ) {

                fail("Enter a complete delivery address", 400);

            }


            /* VALIDATE PHONE */

            const phone =

                typeof body.phone === "string"

                    ? body.phone.replace(/[\s-]/g, "")

                    : "";

            if (!/^(09\d{9}|\+639\d{9})$/.test(phone)) {

                fail(

                    "Enter a valid Philippine mobile number",

                    400

                );

            }


            /* VALIDATE DELIVERY AREA */

            if (!validId(body.schedule)) {

                fail("Select a valid delivery area", 400);

            }


            /* VALIDATE CUSTOMER PIN */

            const deliveryLocation =

                body.deliveryLocation == null

                    ? null

                    : point(body.deliveryLocation);

            if (

                body.deliveryLocation != null &&

                !validPoint(deliveryLocation)

            ) {

                fail("Invalid delivery location", 400);

            }


            /* VALIDATE SHOPPING CART */

            if (

                !Array.isArray(body.items) ||

                !body.items.length ||

                body.items.length > 100

            ) {

                fail("Your shopping cart is empty or invalid", 400);

            }


            /* COMBINE DUPLICATE PRODUCTS */

            const requestedProducts = new Map();

            for (const item of body.items) {

                if (!item || !validId(item.product)) {

                    fail("Invalid product", 400);

                }

                const quantity = Number(item.quantity);

                if (

                    !Number.isFinite(quantity) ||

                    quantity <= 0 ||

                    quantity > 1000 ||

                    !Number.isInteger(quantity * 4)

                ) {

                    fail("Invalid product quantity", 400);

                }

                const id = String(item.product)

                    .toLowerCase();

                const combinedQuantity =

                    (requestedProducts.get(id) || 0) +

                    quantity;

                if (combinedQuantity > 1000) {

                    fail("Product quantity exceeds the limit", 400);

                }

                requestedProducts.set(

                    id,

                    combinedQuantity

                );

            }


            /* =================================
               DATABASE TRANSACTION
            ================================= */

            const session = await mongoose.startSession();

            let order;

            try {

                await session.withTransaction(async () => {


                    /* CHECK DELIVERY SCHEDULE */

                    const schedule = await Schedule.findOne({

                        _id: body.schedule,

                        available: true

                    }).session(session);

                    if (!schedule) {

                        fail(

                            "This delivery area is currently unavailable",

                            400

                        );

                    }


                    /* PREPARE ORDER ITEMS */

                    const items = [];

                    let totalCents = 0;


                    /* CHECK PRODUCTS AND STOCK */

                    for (

                        const [productId, quantity]

                        of requestedProducts

                    ) {

                        const product = await Product.findOne({

                            _id: productId,

                            available: true

                        }).session(session);

                        if (!product) {

                            fail("Product is unavailable", 400);

                        }


                        /* VALIDATE SELLING UNIT */

                        const multiplier =

                            product.unit === "kg"

                                ? 4

                                : 1;

                        if (

                            !Number.isInteger(
                                quantity * multiplier
                            )

                        ) {

                            fail(

                                `Invalid quantity for ${product.name}`,

                                400

                            );

                        }


                        /* VALIDATE PRODUCT PRICE */

                        const price = Number(product.price);

                        if (

                            !Number.isFinite(price) ||

                            price <= 0

                        ) {

                            fail(

                                `Invalid price for ${product.name}`,

                                400

                            );

                        }


                        /* DEDUCT STOCK */

                        const updatedProduct =

                            await Product.findOneAndUpdate(

                                {

                                    _id: productId,

                                    available: true,

                                    stock: {
                                        $gte: quantity
                                    }

                                },

                                {

                                    $inc: {

                                        stock: -quantity

                                    }

                                },

                                {

                                    session,

                                    returnDocument: "after"

                                }

                            );

                        if (!updatedProduct) {

                            fail(

                                `Insufficient stock for ${product.name}`,

                                409

                            );

                        }


                        /* SAVE PRODUCT SNAPSHOT */

                        items.push({

                            product: product._id,

                            name: product.name,

                            unit: product.unit,

                            quantity,

                            price

                        });

                        totalCents += Math.round(

                            price * quantity * 100

                        );

                    }


                    /* VALIDATE FINAL TOTAL */

                    if (

                        !Number.isSafeInteger(totalCents) ||

                        totalCents <= 0

                    ) {

                        fail("Invalid order total", 400);

                    }


                    /* =================================
                       CREATE CUSTOMER ORDER
                    ================================= */

                    [order] = await Order.create(

                        [{

                            user: req.user.id,

                            name: req.user.name,

                            phone,

                            address: body.address.trim(),

                            deliveryLocation,

                            location: schedule.name,

                            window:

                                `${schedule.start} - ${schedule.end}`,

                            date: sunday(),

                            items,

                            total: totalCents / 100,


                            /* RIDER ASSIGNMENT */

                            assignedRider: null,

                            assignedBy: null,

                            assignedAt: null,

                            acceptedAt: null,


                            /* DELIVERY TRACKING */

                            status: "Pending",

                            trackingActive: false,

                            riderLocation: null,

                            estimatedArrivalAt: null,

                            outForDeliveryAt: null,

                            arrivedAt: null,

                            deliveredAt: null,


                            /* PAYMENT INFORMATION */

                            paymentMethod: "cod",

                            paymentStatus: "Unpaid",

                            creditApproved: false,

                            amountPaid: 0,

                            paymentDueDate: null,

                            paidAt: null,

                            paymentHistory: [],

                            sentReminders: [],

                            lastReminderAt: null

                        }],

                        { session }

                    );


                    /* SAVE CUSTOMER DELIVERY INFORMATION */

                    const savedCustomer =

                        await User.updateOne(

                            {

                                _id: req.user.id,

                                role: "customer"

                            },

                            {

                                $set: {

                                    delivery: {

                                        phone,

                                        address: body.address.trim(),

                                        deliveryLocation,

                                        schedule: schedule._id,

                                        updatedAt: new Date()

                                    }

                                }

                            },

                            {

                                session,

                                runValidators: true

                            }

                        );

                    if (savedCustomer.matchedCount !== 1) {

                        fail("Customer account not found", 404);

                    }


                    /* CREATE CUSTOMER NOTIFICATION */

                    await Notification.create(

                        [{

                            user: req.user.id,

                            message: messages.Pending

                        }],

                        { session }

                    );

                });

            } finally {

                await session.endSession();

            }


            /* =================================
               NEW ORDER NOTIFICATION
            ================================= */

            const orderNumber = String(order._id)

                .slice(-8)

                .toUpperCase();

            const orderMessage = [

                "Your order has been successfully placed.",

                `Order #${orderNumber}`,

                `Total payment: ${money(order.total)}`,

                `Delivery date: ${order.date}`,

                `Delivery location: ${order.location}`,

                `Delivery time: ${order.window}`,

                "Please wait for the administrator to confirm your order."

            ].join("\n\n");


            /* SEND EMAIL AND PUSH */

            await notifyCustomer(

                order,

                "Successfully placed",

                orderMessage,

                "orderUpdates"

            );

            res.status(201).json(order);

        })

    );


    /* =====================================
       CUSTOMER: VIEW OWN ORDERS
    ===================================== */

    app.get(

        "/api/orders",

        auth,

        wrap(async (req, res) => {

            if (req.user.role !== "customer") {

                fail("Customer account required", 403);

            }

            const orders = await Order.find({

                user: req.user.id

            })

                .populate("assignedRider", "name photo")
                .sort("-createdAt")

                .lean();

            res.set("Cache-Control", "no-store");

            res.json(

                orders.map(safeTracking)

            );

        })

    );


    /* =====================================
       ADMIN: VIEW ALL ORDERS
    ===================================== */

    app.get(

        "/api/admin/orders",

        auth,

        admin,

        wrap(async (req, res) => {

            const orders = await Order.find()

                .populate(

                    "assignedRider",

                    "name email riderDisabled"

                )

                .populate(

                    "assignedBy",

                    "name"

                )

                .sort("date location createdAt");

            res.set("Cache-Control", "no-store");

            res.json(orders);

        })

    );


    /* =====================================
       ADMIN OR RIDER: UPDATE DELIVERY STATUS
    ===================================== */

    app.patch(

        "/api/admin/orders/:id/status",

        auth,

        adminOrRider,

        wrap(async (req, res) => {

            const body = req.body || {};

            const status = body.status;

            requireId(req.params.id);


            /* VALIDATE DELIVERY STATUS */

            if (!stages.includes(status)) {

                fail("Invalid delivery status", 400);

            }

            let updatedOrder;

            let notificationMessage;


            /* =================================
               DELIVERY AND PAYMENT TRANSACTION
            ================================= */

            await mongoose.connection.transaction(

                async session => {


                    /* FIND CURRENT ORDER */

                    const query = {

                        _id: req.params.id

                    };


                    /* ASSIGNED RIDER ONLY */

                    if (req.user.role === "rider") {

                        if (!riderStatuses.includes(status)) {

                            fail(

                                "Only administrators can confirm or prepare orders",

                                403

                            );

                        }

                        query.assignedRider = req.user.id;

                        query.acceptedAt = {

                            $exists: true,

                            $ne: null

                        };

                    }

                    const order = await Order.findOne(query)

                        .session(session);

                    if (!order) {

                        fail(

                            "Order not found or delivery not assigned and accepted",

                            404

                        );

                    }


                    // Assigned deliveries are controlled by the rider after preparation.
                    if (req.user.role === "admin" && order.assignedRider && riderStatuses.includes(status)) {
                        fail("The assigned rider must update delivery progress", 403);
                    }

                    /* CHECK NEXT DELIVERY STATUS */

                    const currentIndex = stages.indexOf(

                        order.status

                    );

                    const nextIndex = stages.indexOf(status);

                    if (

                        currentIndex < 0 ||

                        nextIndex !== currentIndex + 1

                    ) {

                        fail(

                            "Select the next delivery status",

                            409

                        );

                    }

                    notificationMessage = messages[status];


                    /* =================================
                       FINAL DELIVERY AND PAYMENT
                    ================================= */

                    if (status === "Delivered") {
                        const proof = body.deliveryProof;
                        if (!proof || typeof proof.photo !== "string" || proof.photo.length > 600000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(proof.photo)) {
                            fail("A JPEG proof of delivery photo is required", 400);
                        }
                        const bytes = Buffer.from(proof.photo.split(",")[1], "base64");
                        if (bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216 || bytes[bytes.length-2] !== 255 || bytes[bytes.length-1] !== 217) fail("Invalid JPEG photo", 400);
                        if (typeof proof.receivedBy !== "string" || !proof.receivedBy.trim() || proof.receivedBy.length > 120 || typeof proof.note !== "string" || proof.note.length > 500) fail("Enter valid receiver and delivery note", 400);
                        order.deliveryProof = { photo: proof.photo, receivedBy: proof.receivedBy.trim(), note: proof.note.trim(), uploadedBy: req.user.id, uploadedAt: new Date() };



                        /* PROTECT CREDIT APPROVAL */

                        if (req.user.role === "rider") {

                            const confirmation =

                                body.paymentConfirmation;

                            if (

                                confirmation === "credit" &&

                                !order.creditApproved

                            ) {

                                fail(

                                    "Administrator must approve credit payments",

                                    403

                                );

                            }

                            if (

                                order.creditApproved &&

                                order.paymentMethod === "credit" &&

                                confirmation === "cod"

                            ) {

                                fail(

                                    "Only the administrator can change approved credit terms",

                                    403

                                );

                            }

                        }

                        notificationMessage = confirmDelivery(

                            order,

                            body,

                            req.user.id

                        );

                    }


                    /* =================================
                       UPDATE DELIVERY STATUS
                    ================================= */

                    order.status = status;


                    /* START DELIVERY */

                    if (status === "Out for delivery") {

                        order.outForDeliveryAt = new Date();

                        if (body.estimatedDeliveryMinutes != null) {

                            order.estimatedArrivalAt = eta(

                                validateMinutes(

                                    body.estimatedDeliveryMinutes

                                )

                            );

                        }

                    }


                    /* ARRIVAL CONFIRMATION */

                    if (status === "Arrived") {

                        order.arrivedAt = new Date();

                    }


                    /* DELIVERY COMPLETED */

                    if (status === "Delivered") {

                        order.deliveredAt =

                            order.deliveredAt || new Date();

                    }


                    /* STOP GPS AFTER ARRIVAL */

                    if (!activeStatuses.includes(status)) {

                        order.trackingActive = false;

                        order.riderLocation = null;

                        order.estimatedArrivalAt = null;

                    }


                    /* SAVE DELIVERY AND PAYMENT */

                    updatedOrder = await order.save({

                        session

                    });


                    /* SAVE CUSTOMER NOTIFICATION */

                    await Notification.create(

                        [{

                            user: order.user,

                            message: notificationMessage

                        }],

                        { session }

                    );

                }

            );


            /* =================================
               EMAIL NOTIFICATION SUBJECT
            ================================= */

            let emailSubject = `Order update: ${status}`;

            let emailCategory = "deliveryUpdates";

            switch (status) {

                case "Confirmed":

                    emailSubject =
                        "Your order has been confirmed";

                    emailCategory = "orderUpdates";

                    break;


                case "Preparing":

                    emailSubject =
                        "Your order is being prepared";

                    emailCategory = "orderUpdates";

                    break;


                case "Out for delivery":

                    emailSubject =
                        "Your order is out for delivery";

                    break;


                case "On the way to your house":

                    emailSubject =
                        "We are on the way to your house";

                    break;


                case "Arrived":

                    emailSubject =
                        "Your order has arrived";

                    break;


                case "Delivered":

                    emailSubject =

                        updatedOrder.paymentStatus === "Paid"

                            ? "Order delivered — Fully paid"

                            : "Order delivered — Payment pending";

                    break;

            }


            /* SEND CUSTOMER NOTIFICATIONS */

            await notifyCustomer(

                updatedOrder,

                emailSubject,

                notificationMessage,

                emailCategory

            );


            /* RETURN UPDATED ORDER */

            res.json(

                safeTracking(updatedOrder)

            );

        })

    );

}
