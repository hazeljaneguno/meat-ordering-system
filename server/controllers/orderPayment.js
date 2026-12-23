import mongoose from "mongoose";

import { auth, admin } from "../middleware/auth.js";
import { wrap, fail } from "../middleware/errors.js";

import { push, pushReady } from "../services/push.js";

import {
    paymentDueDate,
    formatDate
} from "../services/deliverySchedule.js";

import Order from "../models/Order.js";
import Notification from "../models/Notification.js";
import Subscription from "../models/Subscription.js";

import { sendEmail } from "../services/email.js";
/* ========================================
   PAYMENT UTILITIES
======================================== */

function cents(value) {
    return Math.round(Number(value) * 100);
}

function money(value) {
    return new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP"
    }).format(value);
}

function getBalance(order) {
    return Math.max(
        0,
        cents(order.total) -
        cents(order.amountPaid || 0)
    ) / 100;
}

function getPaymentStatus(order) {

    if (getBalance(order) === 0) {
        return "Paid";
    }

    if (
        order.paymentDueDate &&
        Date.now() > new Date(order.paymentDueDate).getTime()
    ) {
        return "Overdue";
    }

    return order.amountPaid > 0
        ? "Partially paid"
        : "Unpaid";
}


/* ========================================
   SEND PHONE PUSH NOTIFICATION
======================================== */

async function sendPush(userId, message) {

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
                            "Payment push failed:",
                            error.statusCode || error.name
                        );

                    }

                }

            })

        );

    } catch (error) {

        console.warn(
            "Payment push failed:",
            error.name
        );

    }

}

/* ========================================
   SEND PHONE AND EMAIL NOTIFICATIONS
======================================== */

async function sendPaymentNotification(
    userId,
    subject,
    message
) {

    const [, emailResult] = await Promise.allSettled([

        sendPush(
            userId,
            message
        ),

        sendEmail(
            userId,
            subject,
            message,
            "paymentReminders"
        )

    ]);

    return {

        emailAccepted:
            emailResult.status === "fulfilled" &&
            emailResult.value === true

    };

}

/* ========================================
   REGISTER PAYMENT ROUTES
======================================== */

export default function register(app) {

    /* ====================================
       UPDATE PAYMENT INFORMATION
    ==================================== */

    app.patch(
        "/api/admin/orders/:id/payment",

        auth,
        admin,

        wrap(async (req, res) => {

            if (!mongoose.isValidObjectId(req.params.id)) {
                fail("Invalid order ID", 400);
            }

            const body = req.body || {};

            let updatedOrder;
            let message;

            await mongoose.connection.transaction(
                async session => {

                    const order = await Order.findById(
                        req.params.id
                    ).session(session);

                    if (!order) {
                        fail("Order not found", 404);
                    }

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


                    /* CHANGE PAYMENT ARRANGEMENT */

                    if (body.paymentMethod !== undefined) {

                        if (
                            !["cod", "credit"].includes(
                                body.paymentMethod
                            )
                        ) {
                            fail("Invalid payment method", 400);
                        }

                        if (order.paymentStatus === "Paid") {
                            fail("Order is already paid", 409);
                        }

                        if (
                            order.status === "Delivered" &&
                            !order.deliveredAt
                        ) {
                            fail(
                                "Verify the actual delivery date first",
                                409
                            );
                        }

                        order.paymentMethod = body.paymentMethod;

                        order.creditApproved =
                            body.paymentMethod === "credit";

                        if (order.deliveredAt) {

                            order.paymentDueDate = paymentDueDate(
                                order.deliveredAt,
                                order.paymentMethod
                            );

                        }

                        order.paymentStatus =
                            getPaymentStatus(order);

                        message = order.paymentMethod === "credit"

                            ? "Your request to pay after one week has been approved."

                            : "Your payment arrangement is cash on delivery.";

                    }


                    /* RECORD RECEIVED PAYMENT */

                    else if (
                        body.amount !== undefined ||
                        body.paymentStatus === "Paid"
                    ) {

                        const remainingCents =
                            totalCents - paidCents;

                        if (remainingCents <= 0) {
                            fail("Order is already fully paid", 409);
                        }

                        const amount =
                            body.paymentStatus === "Paid"
                                ? remainingCents / 100
                                : body.amount;

                        const amountCents = cents(amount);

                        if (
                            typeof amount !== "number" ||
                            !Number.isFinite(amount) ||
                            !Number.isSafeInteger(amountCents) ||
                            Math.abs(amount * 100 - amountCents) > 0.000001 ||
                            amountCents <= 0 ||
                            amountCents > remainingCents
                        ) {
                            fail("Invalid payment amount", 400);
                        }

                        const now = new Date();

                        order.amountPaid =
                            (paidCents + amountCents) / 100;

                        order.paymentHistory.push({
                            amount: amountCents / 100,
                            receivedAt: now,
                            receivedBy: req.user.id,
                            note: String(body.note || "")
                                .trim()
                                .slice(0, 500)
                        });

                        order.paymentStatus =
                            getPaymentStatus(order);

                        if (order.paymentStatus === "Paid") {

                            order.paidAt = now;

                            message =
                                `Your payment of ${money(amount)} ` +
                                "has been received. Your order is fully paid. Thank you!";

                        } else {

                            message =
                                `Payment received: ${money(amount)}. ` +
                                `Remaining balance: ${money(getBalance(order))}.`;

                        }

                    } else {

                        fail("No valid payment action provided", 400);

                    }


                    /* SAVE PAYMENT AND NOTIFICATION */

                    updatedOrder = await order.save({ session });

                    await Notification.create(
                        [{
                            user: order.user,
                            message
                        }],
                        { session }
                    );

                }
            );


/* ========================================
   SEND PAYMENT NOTIFICATIONS
======================================== */

const orderNumber = String(updatedOrder._id)
    .slice(-8)
    .toUpperCase();

const subject =
    updatedOrder.paymentStatus === "Paid"
        ? `Order #${orderNumber} — Fully paid`
        : `Order #${orderNumber} — Payment received`;

const notificationResult = await sendPaymentNotification(
    updatedOrder.user,
    subject,
    message
);

console.log(
    "Payment email accepted:",
    notificationResult.emailAccepted
);

res.json(updatedOrder);

        })
    );


    /* ====================================
       SEND MANUAL PAYMENT REMINDER
    ==================================== */

    app.post(
        "/api/admin/orders/:id/reminder",

        auth,
        admin,

        wrap(async (req, res) => {

            if (!mongoose.isValidObjectId(req.params.id)) {
                fail("Invalid order ID", 400);
            }

            let customerId;
            let message;

            await mongoose.connection.transaction(
                async session => {

                    const order = await Order.findById(
                        req.params.id
                    ).session(session);

                    if (!order) {
                        fail("Order not found", 404);
                    }

                    if (order.status !== "Delivered") {
                        fail("Order has not been delivered", 400);
                    }

                    if (order.paymentStatus === "Unverified") {
                        fail("Verify payment information first", 400);
                    }

                    const balance = getBalance(order);

                    if (
                        order.paymentStatus === "Paid" ||
                        balance <= 0
                    ) {
                        fail("Order is already fully paid", 400);
                    }

                    if (!order.paymentDueDate) {
                        fail("Payment due date is missing", 400);
                    }


                    /* PREVENT REPEATED REMINDERS */

                    const cooldown = 60 * 60 * 1000;

                    if (
                        order.lastReminderAt &&
                        Date.now() -
                        new Date(order.lastReminderAt).getTime()
                        < cooldown
                    ) {
                        fail(
                            "Please wait one hour before sending another reminder",
                            429
                        );
                    }


                    /* CREATE PAYMENT MESSAGE */

                    message =
                        `Payment reminder: Your outstanding balance is ` +
                        `${money(balance)}. ` +
                        `Payment due: ${formatDate(order.paymentDueDate)}.`;

                    customerId = order.user;

                    order.lastReminderAt = new Date();

                    order.paymentStatus =
                        getPaymentStatus(order);

                    await order.save({ session });

                    await Notification.create(
                        [{
                            user: customerId,
                            message
                        }],
                        { session }
                    );

                }
            );

            await sendPush(customerId, message);

            res.json({
                ok: true,
                message: "Payment reminder recorded"
            });

        })
    );

}