import mongoose from "mongoose";

import Order from "../models/Order.js";
import Notification from "../models/Notification.js";
import Subscription from "../models/Subscription.js";
import { sendEmail } from "./email.js";
import { push, pushReady } from "./push.js";

import {
    daysUntilPayment,
    formatDate
} from "./deliverySchedule.js";


/* =========================================
   PAYMENT CONFIGURATION
========================================= */

const REMINDER_DAYS = [2, 1, 0];

const PAYMENT_STATUSES = [
    "Unpaid",
    "Partially paid",
    "Overdue"
];


/* =========================================
   FORMAT CURRENCY
========================================= */

function money(value) {

    return new Intl.NumberFormat("en-PH", {

        style: "currency",

        currency: "PHP"

    }).format(value);

}


/* =========================================
   CALCULATE OUTSTANDING BALANCE
========================================= */

function getBalance(order) {

    const total = Math.round(
        Number(order.total) * 100
    );

    const paid = Math.round(
        Number(order.amountPaid || 0) * 100
    );

    return Math.max(0, total - paid) / 100;

}


/* =========================================
   GENERATE PAYMENT REMINDER
========================================= */

function getReminder(order, now) {

    const balance = getBalance(order);

    if (
        !Number.isFinite(balance) ||
        balance <= 0 ||
        !order.paymentDueDate
    ) {
        return null;
    }

    const days = daysUntilPayment(
        order.paymentDueDate,
        now
    );

    if (days === null) return null;

    const amount = money(balance);

    const due = formatDate(
        order.paymentDueDate
    );

    let key;
    let message;


    /* TWO DAYS BEFORE PAYMENT */

    if (days === 2) {

        key = "two-days-before";

        message =
            `Your outstanding balance of ${amount} ` +
            `is due in two days, on ${due}.`;

    }


    /* ONE DAY BEFORE PAYMENT */

    else if (days === 1) {

        key = "one-day-before";

        message =
            `Reminder: Your payment of ${amount} ` +
            "is due tomorrow. Please prepare your payment.";

    }


    /* PAYMENT DUE TODAY */

    else if (days === 0) {

        key = "due-today";

        message =
            `Your payment of ${amount} is due today. ` +
            "Thank you for your cooperation.";

    }


    /* OVERDUE PAYMENT */

    else if (days < 0) {

        key = "overdue";

        message =
            `Your outstanding balance of ${amount} ` +
            `was due on ${due}. ` +
            "Please contact us to arrange your payment.";

    }


    /* NO REMINDER NEEDED */

    else {

        return null;

    }


    /* UNIQUE REMINDER IDENTIFIER */

    return {

        key: `${new Date(order.paymentDueDate).toISOString()}:${key}`,

        message,

        overdue: days < 0

    };

}


/* =========================================
   SEND PHONE PUSH NOTIFICATION
========================================= */

async function sendPushNotification(
    userId,
    message
) {

    if (!pushReady) return;

    try {

        const subscriptions =
            await Subscription.find({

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
                            "Payment push failed:",
                            error.statusCode || error.name
                        );

                    }

                }

            })

        );

    } catch (error) {

        console.warn(
            "Unable to send payment notification:",
            error.name
        );

    }

}


/* =========================================
   PROCESS INDIVIDUAL ORDER
========================================= */

async function processOrder(orderId, now) {

    let notification = null;

    await mongoose.connection.transaction(

        async session => {

            // Reset if MongoDB retries the transaction
            notification = null;


            /* FIND CURRENT ORDER */

            const order = await Order.findOne({

                _id: orderId,

                status: "Delivered",

                paymentStatus: {
                    $in: PAYMENT_STATUSES
                },

                paymentDueDate: {
                    $ne: null
                }

            }).session(session);


            if (!order) return;


            /* GENERATE REMINDER */

            const reminder = getReminder(
                order,
                now
            );

            if (!reminder) return;


            /* PREVENT DUPLICATE REMINDERS */

            if (
                (order.sentReminders || [])
                    .includes(reminder.key)
            ) {
                return;
            }


            /* UPDATE PAYMENT STATUS */

            if (reminder.overdue) {

                order.paymentStatus = "Overdue";

            }


            /* RECORD REMINDER */

            order.sentReminders.push(
                reminder.key
            );

            order.lastReminderAt = now;

            await order.save({ session });


            /* SAVE IN-APP NOTIFICATION */

            await Notification.create(

                [{

                    user: order.user,

                    message: reminder.message

                }],

                { session }

            );


            notification = {

                user: order.user,

                message: reminder.message

            };

        }

    );


/* =========================================
   SEND PUSH AND EMAIL AFTER TRANSACTION
========================================= */

if (notification) {

    const [, emailResult] = await Promise.allSettled([

        /* PHONE PUSH NOTIFICATION */

        sendPushNotification(

            notification.user,

            notification.message

        ),


        /* GMAIL NOTIFICATION */

        sendEmail(

            notification.user,

            "Fresh Meat Shop — Payment reminder",

            notification.message,

            "paymentReminders"

        )

    ]);


    /* CHECK EMAIL RESULT */

    const emailAccepted =

        emailResult.status === "fulfilled" &&

        emailResult.value === true;


    if (emailAccepted) {

        console.log("Payment reminder email accepted");

    } else {

        console.warn(
            "Payment reminder email skipped or unsuccessful"
        );

    }

    return true;

}

return false;

}


/* =========================================
   CHECK ALL OUTSTANDING PAYMENTS
========================================= */

export async function runPaymentReminders() {

    console.log(
        "Checking outstanding customer payments..."
    );

    const now = new Date();

    let checked = 0;

    let sent = 0;

    let failed = 0;


    /* FIND DELIVERED AND UNPAID ORDERS */

    const orders = Order.find({

        status: "Delivered",

        paymentStatus: {
            $in: PAYMENT_STATUSES
        },

        paymentDueDate: {
            $type: "date"
        }

    })
        .select("_id")
        .cursor();


    /* PROCESS ORDERS */

    for await (const order of orders) {

        checked++;

        try {

            const result = await processOrder(

                order._id,

                now

            );

            if (result) sent++;

        } catch (error) {

            failed++;

            console.error(
                "Payment reminder failed:",
                order._id,
                error.message
            );

        }

    }


    /* DISPLAY RESULTS */

    console.log("Payment reminder check completed");

    console.log("Orders checked:", checked);

    console.log("Reminders recorded:", sent);

    console.log("Failed:", failed);

    return {

        checked,

        sent,

        failed

    };

}