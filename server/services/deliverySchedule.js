/* =========================================
   DELIVERY AND PAYMENT CONFIGURATION
========================================= */

const PHILIPPINE_OFFSET = 8 * 60 * 60 * 1000;

const DELIVERY_DAY = 0; // Sunday

const ONE_DAY = 24 * 60 * 60 * 1000;

export const CREDIT_DAYS = 7;

export const TIME_ZONE = "Asia/Manila";


/* =========================================
   GET PHILIPPINE DATE
========================================= */

export function philippineDate(value = new Date()) {

    return new Date(
        new Date(value).getTime() + PHILIPPINE_OFFSET
    );

}


/* =========================================
   GET NEXT SUNDAY DELIVERY DATE
========================================= */

export function sunday() {

    const local = philippineDate();

    let days = (
        DELIVERY_DAY - local.getUTCDay() + 7
    ) % 7;

    // Orders placed on Sunday go to next Sunday

    if (days === 0) {
        days = 7;
    }

    local.setUTCDate(
        local.getUTCDate() + days
    );

    return local.toISOString().slice(0, 10);

}


/* =========================================
   CALCULATE PAYMENT DUE DATE
========================================= */

export function paymentDueDate(
    deliveredAt,
    paymentMethod = "cod"
) {

    if (!deliveredAt) return null;

    const local = philippineDate(deliveredAt);

    if (!Number.isFinite(local.getTime())) {
        throw new Error("Invalid delivery date");
    }

    if (!["cod", "credit"].includes(paymentMethod)) {
        throw new Error("Invalid payment method");
    }

    // Credit customers have seven calendar days

    if (paymentMethod === "credit") {

        local.setUTCDate(
            local.getUTCDate() + CREDIT_DAYS
        );

    }

    // Payment is due by the end of the Philippine day

    local.setUTCHours(23, 59, 59, 999);

    return new Date(
        local.getTime() - PHILIPPINE_OFFSET
    );

}


/* =========================================
   DAYS REMAINING BEFORE PAYMENT
========================================= */

export function daysUntilPayment(
    dueDate,
    now = new Date()
) {

    if (!dueDate) return null;

    const today = philippineDate(now);

    const due = philippineDate(dueDate);

    if (
        !Number.isFinite(today.getTime()) ||
        !Number.isFinite(due.getTime())
    ) {
        return null;
    }

    today.setUTCHours(0, 0, 0, 0);

    due.setUTCHours(0, 0, 0, 0);

    return Math.round(
        (due.getTime() - today.getTime()) / ONE_DAY
    );

}


/* =========================================
   CHECK OVERDUE PAYMENT
========================================= */

export function isPaymentOverdue(order) {

    if (
        order.status !== "Delivered" ||
        order.paymentStatus === "Paid" ||
        order.paymentStatus === "Unverified" ||
        !order.paymentDueDate
    ) {

        return false;

    }

    const balance =
        Number(order.total) -
        Number(order.amountPaid || 0);

    return (
        balance > 0 &&
        Date.now() >
            new Date(order.paymentDueDate).getTime()
    );

}


/* =========================================
   FORMAT PHILIPPINE DATE
========================================= */

export function formatDate(value) {

    if (!value) return "";

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
        return "";
    }

    return date.toLocaleDateString("en-PH", {

        weekday: "long",

        month: "long",

        day: "numeric",

        year: "numeric",

        timeZone: TIME_ZONE

    });

}