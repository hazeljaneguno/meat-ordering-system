import { point, eta, activeStatuses } from "../services/tracking.js";
import mongoose from "mongoose";


/* =========================================
   MIDDLEWARE
========================================= */

import { auth, admin } from "../middleware/auth.js";
import { wrap, fail } from "../middleware/errors.js";


/* =========================================
   NOTIFICATION SERVICES
========================================= */

import { push, pushReady } from "../services/push.js";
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


/* =========================================
   DELIVERY NOTIFICATION MESSAGES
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

                    if ([404, 410].includes(error.statusCode)) {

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
   CONFIRM DELIVERY AND PAYMENT
========================================= */

function confirmDelivery(order, body, adminId) {

    const confirmation = body.paymentConfirmation;


    /* VALIDATE PAYMENT CONFIRMATION */

    if (!["paid", "cod", "credit"].includes(confirmation)) {

        fail(
            "Confirm whether the customer has paid or will pay later.",
            400
        );

    }


    /* VALIDATE EXISTING PAYMENT RECORD */

    const totalCents = cents(order.total);

    const paidCents = cents(order.amountPaid || 0);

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


    /* RECORD ACTUAL DELIVERY DATE */

    order.deliveredAt = now;


    /* =====================================
       CUSTOMER HAS FULLY PAID
    ===================================== */

    if (confirmation === "paid") {

        if (remainingCents > 0) {

            order.paymentHistory.push({

                amount: remainingCents / 100,

                receivedAt: now,

                receivedBy: adminId,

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


    /* =====================================
       CUSTOMER ALREADY FULLY PAID
    ===================================== */

    if (remainingCents <= 0) {

        fail(
            "This order is already fully paid. Select Fully paid.",
            409
        );

    }


    /* =====================================
       CUSTOMER HAS NOT FULLY PAID
    ===================================== */

    order.paymentMethod = confirmation;

    order.creditApproved =
        confirmation === "credit";

    order.paymentStatus =
        paidCents > 0
            ? "Partially paid"
            : "Unpaid";

    order.paidAt = null;


    /* CALCULATE PAYMENT DEADLINE */

    order.paymentDueDate = paymentDueDate(

        now,

        order.paymentMethod

    );


    /* RESET SCHEDULED REMINDER HISTORY */

    order.sentReminders = [];

    order.lastReminderAt = null;


    /* GENERATE CUSTOMER NOTIFICATION */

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

const deliveryStaff = (req,res,next) => ["admin","rider"].includes(req.user.role) ? next() : res.status(403).json({error:"Delivery staff only"});

export default function register(app) {
    app.get('/api/orders/:id/tracking', auth, wrap(async (req,res) => {
        const query = {_id:req.params.id};
        if (req.user.role === 'rider') query.assignedRider = req.user.id;
        else if (req.user.role !== 'admin') query.user = req.user.id;
        const order = await Order.findOne(query).select('status deliveryLocation riderLocation trackingActive estimatedArrivalAt');
        if (!order) fail('Order not found',404);
        if (!order.trackingActive || !activeStatuses.includes(order.status)) order.riderLocation = undefined;
        res.set('Cache-Control','no-store').json(order);
    }));
    // Add a missing pin to an existing order, without changing its address or payment.
    app.patch('/api/orders/:id/location', auth, wrap(async (req,res) => {
        if (!mongoose.isValidObjectId(req.params.id)) fail('Invalid order ID',400);
        const location = point(req.body?.deliveryLocation);
        if (!location) fail('Select a delivery location',400);
        const query = {_id:req.params.id};
        const isAdmin = req.user.role === 'admin';
        if (!isAdmin) query.user = req.user.id;
        const existing = await Order.findOne(query).select('status deliveryLocation');
        if (!existing) fail('Order not found',404);
        const allowed = isAdmin ? ['Pending','Confirmed','Preparing',...activeStatuses] : ['Pending','Confirmed','Preparing'];
        if (!allowed.includes(existing.status)) fail('Contact the shop to add a location at this delivery stage',409);
        const updated = await Order.findOneAndUpdate({...query,status:{$in:allowed},$or:[{'deliveryLocation.latitude':null},{'deliveryLocation.longitude':null}]},{$set:{deliveryLocation:location}},{returnDocument:'after',runValidators:true}).select('status deliveryLocation riderLocation trackingActive estimatedArrivalAt');
        if (!updated) fail('A location is already saved or the order status changed',409);
        if (!updated.trackingActive || !activeStatuses.includes(updated.status)) updated.riderLocation = undefined;
        res.set('Cache-Control','no-store').json(updated);
    }));
    app.patch('/api/admin/orders/:id/tracking', auth, deliveryStaff, wrap(async (req,res) => {
        const body = req.body || {};
        const changes = {};
        if (body.active === false) { changes.trackingActive = false; changes.riderLocation = null; }
        else if (body.location != null) { changes.riderLocation = {...point(body.location),updatedAt:new Date()}; changes.trackingActive = true; }
        if (body.minutes != null) changes.estimatedArrivalAt = eta(body.minutes);
        if (!Object.keys(changes).length) fail('No tracking update',400);
        const order = await Order.findOneAndUpdate({_id:req.params.id,status:{$in:activeStatuses},...(req.user.role === "rider" ? {assignedRider:req.user.id,acceptedAt:{$ne:null}} : {})},{$set:changes},{returnDocument:'after',runValidators:true}).select('status deliveryLocation riderLocation trackingActive estimatedArrivalAt');
        if (!order) fail('Order is not out for delivery',409);
        res.json(order);
    }));

    /* =====================================
       CUSTOMER: PLACE ORDER
    ===================================== */

    app.post(

        "/api/orders",

        auth,

        wrap(async (req, res) => {

            const body = req.body || {};


            /* REQUIRE CUSTOMER ACCOUNT */

            if (req.user.role !== "customer") {

                fail("Customer account required", 403);

            }


            /* VALIDATE DELIVERY ADDRESS */

            if (
                typeof body.address !== "string" ||
                !body.address.trim() ||
                body.address.length > 1000
            ) {

                fail("Enter a complete delivery address");

            }


            /* VALIDATE CONTACT NUMBER */

            const phone =
                typeof body.phone === "string"

                    ? body.phone.replace(/[\s-]/g, "")

                    : "";

            if (!/^(09\d{9}|\+639\d{9})$/.test(phone)) {

                fail("Enter a valid Philippine mobile number");

            }


            /* VALIDATE DELIVERY AREA */

            if (!mongoose.isValidObjectId(body.schedule)) {

                fail("Select a valid delivery area");

            }


            /* VALIDATE ORDER ITEMS */

            if (
                !Array.isArray(body.items) ||
                !body.items.length ||
                body.items.length > 100
            ) {

                fail("Your shopping cart is empty or invalid");

            }


            /* COMBINE DUPLICATE PRODUCTS */

            const requestedProducts = new Map();

            for (const item of body.items) {

                if (
                    !item ||
                    !mongoose.isValidObjectId(item.product)
                ) {

                    fail("Invalid product");

                }

                const quantity = Number(item.quantity);

                if (
                    !Number.isFinite(quantity) ||
                    quantity <= 0 ||
                    quantity > 1000 ||
                    !Number.isInteger(quantity * 4)
                ) {

                    fail("Invalid product quantity");

                }

                const id = String(
                    item.product
                ).toLowerCase();

                const combinedQuantity =

                    (requestedProducts.get(id) || 0) +

                    quantity;

                if (combinedQuantity > 1000) {

                    fail("Product quantity exceeds the limit");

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
                            "This delivery area is currently unavailable"
                        );

                    }


                    /* ORDER ITEMS */

                    const items = [];

                    let totalCents = 0;


                    /* CHECK PRODUCTS AND INVENTORY */

                    for (
                        const [productId, quantity]
                        of requestedProducts
                    ) {

                        const product = await Product.findOne({

                            _id: productId,

                            available: true

                        }).session(session);

                        if (!product) {

                            fail("Product is unavailable");

                        }


                        /* VALIDATE SELLING UNIT */

                        const multiplier =
                            product.unit === "kg" ? 4 : 1;

                        if (
                            !Number.isInteger(
                                quantity * multiplier
                            )
                        ) {

                            fail(
                                `Invalid quantity for ${product.name}`
                            );

                        }


                        /* VALIDATE PRODUCT PRICE */

                        const price = Number(product.price);

                        if (
                            !Number.isFinite(price) ||
                            price <= 0
                        ) {

                            fail(
                                `Invalid price for ${product.name}`
                            );

                        }


/* =========================================
   DEDUCT AVAILABLE STOCK
========================================= */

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
        `Insufficient stock for ${product.name}`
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


                        /* CALCULATE ORDER TOTAL */

                        totalCents += Math.round(

                            price * quantity * 100

                        );

                    }


                    /* VALIDATE FINAL TOTAL */

                    if (
                        !Number.isSafeInteger(totalCents) ||
                        totalCents <= 0
                    ) {

                        fail("Invalid order total");

                    }


                    /* =================================
                       CREATE ORDER
                    ================================= */

                    [order] = await Order.create(

                        [{

                            user: req.user.id,

                            name: req.user.name,

                            phone,

                            address: body.address.trim(),
                            deliveryLocation: point(body.deliveryLocation),

                            location: schedule.name,

                            window:
                                `${schedule.start} - ${schedule.end}`,

                            date: sunday(),

                            items,

                            total: totalCents / 100,


                            /* DELIVERY INFORMATION */

                            status: "Pending",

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


                    /* =================================
                       SAVE CUSTOMER DELIVERY DETAILS
                    ================================= */

                    const savedCustomer = await User.updateOne(

                        {
                            _id: req.user.id,

                            role: "customer"
                        },

                        {
                            $set: {

                                delivery: {

                                    phone,

                                    address: body.address.trim(),
                            deliveryLocation: point(body.deliveryLocation),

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

                        fail(
                            "Customer account not found",
                            404
                        );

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


            /* RETURN SUCCESSFUL ORDER */

            /* =========================================
   NEW ORDER NOTIFICATION
========================================= */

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


/* SEND PHONE AND EMAIL NOTIFICATIONS */

await Promise.allSettled([

    sendPushNotification(

        order.user,

        orderMessage

    ),

    sendEmail(

        order.user,

        `Order #${orderNumber} — Successfully placed`,

        orderMessage,

        "orderUpdates"

    )

]);


/* RETURN SUCCESSFUL ORDER */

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

            const orders = await Order.find({

                user: req.user.id

            }).sort("-createdAt");

            res.json(orders);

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

                .sort("date location createdAt");

            res.json(orders);

        })

    );


    /* =====================================
       ADMIN: UPDATE DELIVERY STATUS
    ===================================== */

    app.patch(

        "/api/admin/orders/:id/status",

        auth,

        deliveryStaff,

        wrap(async (req, res) => {

            const body = req.body || {};

            const status = body.status;


            /* VALIDATE ORDER ID */

            if (!mongoose.isValidObjectId(req.params.id)) {

                fail("Invalid order ID", 400);

            }


            /* VALIDATE DELIVERY STATUS */

            if (!stages.includes(status)) {

                fail("Invalid delivery status", 400);

            }


            let updatedOrder;

            let notificationMessage;


            /* =================================
               UPDATE DELIVERY AND PAYMENT
            ================================= */

            await mongoose.connection.transaction(

                async session => {

                    /* FIND CURRENT ORDER */

                    const order = await Order.findById(

                        req.params.id

                    ).session(session);

                    if (!order) {

                        fail("Order not found", 404);

                    }


                    if (req.user.role === "rider" && (String(order.assignedRider) !== req.user.id || !order.acceptedAt || !["Out for delivery","On the way to your house","Arrived","Delivered"].includes(status))) fail("Assigned and accepted deliveries only",403);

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


                    /* DEFAULT DELIVERY MESSAGE */

                    notificationMessage = messages[status];


                    /* =================================
                       FINAL DELIVERY CONFIRMATION
                    ================================= */

                    if (status === "Delivered") {

                        if (req.user.role === "rider" && body.paymentConfirmation === "credit" && !order.creditApproved) fail("Admin must approve credit",403);
                        notificationMessage = confirmDelivery(

                            order,

                            body,

                            req.user.id

                        );

                    }


                    /* UPDATE DELIVERY STATUS */

                    order.status = status;
                    if (status === "Out for delivery" && body.estimatedDeliveryMinutes != null) order.estimatedArrivalAt = eta(body.estimatedDeliveryMinutes);
                    if (!activeStatuses.includes(status)) { order.trackingActive = false; order.riderLocation = undefined; order.estimatedArrivalAt = undefined; }


                    /* SAVE DELIVERY AND PAYMENT TOGETHER */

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


/* ORDER CONFIRMATION */

if (status === "Confirmed") {

    emailSubject = "Your order has been confirmed";

    emailCategory = "orderUpdates";

}


/* PREPARING ORDER */

else if (status === "Preparing") {

    emailSubject = "Your order is being prepared";

    emailCategory = "orderUpdates";

}


/* OUT FOR DELIVERY */

else if (status === "Out for delivery") {

    emailSubject = "Your order is out for delivery";

}


/* ON THE WAY */

else if (status === "On the way to your house") {

    emailSubject = "We are on the way to your house";

}


/* ARRIVED */

else if (status === "Arrived") {

    emailSubject = "Your order has arrived";

}


/* DELIVERED */

else if (status === "Delivered") {

    if (updatedOrder.paymentStatus === "Paid") {

        emailSubject = "Order delivered — Fully paid";

    } else {

        emailSubject = "Order delivered — Payment pending";

    }

}
const orderNumber = String(updatedOrder._id)
    .slice(-8)
    .toUpperCase();

emailSubject = `Order #${orderNumber} — ${emailSubject}`;

/* =========================================
   SEND IMMEDIATE NOTIFICATIONS
========================================= */

const startedAt = Date.now();

const [emailResult, pushResult] =
    await Promise.allSettled([

        /* SEND GMAIL NOTIFICATION */

        sendEmail(

            updatedOrder.user,

            emailSubject,

            notificationMessage,

            emailCategory

        ),


        /* SEND PHONE NOTIFICATION */

        sendPushNotification(

            updatedOrder.user,

            notificationMessage

        )

    ]);


/* =========================================
   NOTIFICATION RESULTS
========================================= */

console.log("Notification results:", {

    order: String(updatedOrder._id),

    emailAccepted:
        emailResult.status === "fulfilled" &&
        emailResult.value === true,

    pushTaskCompleted:
        pushResult.status === "fulfilled",

    duration: `${Date.now() - startedAt}ms`

});

/* =================================
   RETURN UPDATED ORDER
================================= */

res.json(updatedOrder);

        })

    );

}