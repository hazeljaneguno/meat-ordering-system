import React, { useState, useEffect } from "react";

import { api } from "../services/api";
import { isPushSupported } from "../services/push";

import "../styles/notifications.css";


/* ========================================
   NOTIFICATION CATEGORY
======================================== */

function isPaymentNotification(message = "") {

    return /payment|balance|unpaid|overdue|fully paid|credit/i
        .test(message);

}


/* ========================================
   NOTIFICATION ICON
======================================== */

function getNotificationIcon(message = "") {

    const text = message.toLowerCase();

    // Payment received

    if (
        text.includes("payment received") ||
        text.includes("fully paid") ||
        text.includes("payment has been received")
    ) {
        return "✓";
    }

    // Overdue payment

    if (
        text.includes("overdue") ||
        text.includes("was due")
    ) {
        return "⚠";
    }

    // Payment reminder

    if (isPaymentNotification(message)) {
        return "₱";
    }

    // Delivery notifications

    if (text.includes("arrived")) {
        return "📍";
    }

    if (text.includes("delivered")) {
        return "✓";
    }

    if (
        text.includes("preparing") ||
        text.includes("packed")
    ) {
        return "📦";
    }

    if (
        text.includes("confirmed") ||
        text.includes("completed")
    ) {
        return "✓";
    }

    if (
        text.includes("delivery") ||
        text.includes("on the way") ||
        text.includes("heading")
    ) {
        return "🚚";
    }

    return "🔔";

}


/* ========================================
   FORMAT NOTIFICATION DATE
======================================== */

function formatDate(value) {

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
        return "";
    }

    return date.toLocaleString("en-PH", {

        month: "short",
        day: "numeric",
        year: "numeric",

        hour: "numeric",
        minute: "2-digit",

        hour12: true,

        timeZone: "Asia/Manila"

    });

}


/* ========================================
   CHECK PUSH PERMISSION
======================================== */

function getPermission() {

    if (!isPushSupported()) {
        return "unsupported";
    }

    return Notification.permission;

}


/* ========================================
   NOTIFICATIONS COMPONENT
======================================== */

export default function Notifications({

    user,
    tab,
    T,
    notes = [],
    run,
    refresh,
    enable

}) {

    const [filter, setFilter] = useState("All");

    const [enabling, setEnabling] = useState(false);

    const [marking, setMarking] = useState(false);

    const [connected, setConnected] = useState(false);

    const [error, setError] = useState("");

    const [permission, setPermission] =
        useState(getPermission);


    /* ====================================
       CHECK NOTIFICATION PERMISSION
    ==================================== */

    useEffect(() => {

        function checkPermission() {

            const current = getPermission();

            setPermission(current);

            if (current !== "granted") {
                setConnected(false);
            }

        }

        checkPermission();

        window.addEventListener(
            "focus",
            checkPermission
        );

        return () => {

            window.removeEventListener(
                "focus",
                checkPermission
            );

        };

    }, []);


    /* ====================================
       RESET WHEN ACCOUNT CHANGES
    ==================================== */

    useEffect(() => {

        setFilter("All");
        setConnected(false);
        setError("");

    }, [user?.token]);


    /* ====================================
       NOTIFICATION COUNTS
    ==================================== */

    const unreadCount = notes.filter(
        note => !note.read
    ).length;

    const paymentCount = notes.filter(
        note => isPaymentNotification(note.message)
    ).length;


    /* ====================================
       FILTER NOTIFICATIONS
    ==================================== */

    const filteredNotes = notes

        .filter(note => {

            if (filter === "Unread") {
                return !note.read;
            }

            if (filter === "Payments") {
                return isPaymentNotification(
                    note.message
                );
            }

            if (filter === "Orders") {
                return !isPaymentNotification(
                    note.message
                );
            }

            return true;

        })

        .sort((a, b) =>

            new Date(b.createdAt) -
            new Date(a.createdAt)

        );


    /* ====================================
       ENABLE PHONE NOTIFICATIONS
    ==================================== */

    async function handleEnable() {

        if (enabling) return;

        setEnabling(true);
        setError("");

        try {

            await enable();

            setConnected(true);

        } catch (error) {

            setConnected(false);

            setError(
                error.message ||
                "Unable to enable notifications."
            );

        } finally {

            setEnabling(false);

            setPermission(getPermission());

        }

    }


    /* ====================================
       MARK ALL AS READ
    ==================================== */

    async function markAllRead() {

        if (marking || !unreadCount) return;

        setMarking(true);
        setError("");

        try {

            await api(
                "/notifications/read",
                "POST"
            );

            await refresh();

        } catch (error) {

            setError(
                error.message ||
                "Unable to update notifications."
            );

        } finally {

            setMarking(false);

        }

    }


    /* ====================================
       CHECK ACTIVE PAGE
    ==================================== */

    if (tab !== "Notifications") {
        return null;
    }


    /* ====================================
       REQUIRE CUSTOMER LOGIN
    ==================================== */

    if (!user) {

        return (

            <section className="notifications-empty">

                <div className="notification-empty-icon">
                    🔔
                </div>

                <h2>Notifications</h2>

                <p>
                    Sign in to receive delivery
                    and payment notifications.
                </p>

                <button
                    type="button"
                    onClick={() => T("Login")}
                >
                    Sign in
                </button>

            </section>

        );

    }


    /* ====================================
       NOTIFICATION INTERFACE
    ==================================== */

    return (

        <section className="notifications-page">

            {/* PAGE HEADER */}

            <div className="notifications-heading">

                <div>

                    <h2>Notifications</h2>

                    <p>
                        Order updates, Sunday deliveries
                        and payment reminders.
                    </p>

                </div>

                <button
                    type="button"
                    className="mark-read-button"
                    disabled={marking || !unreadCount}
                    onClick={markAllRead}
                >

                    {marking
                        ? "Updating..."
                        : "Mark all as read"}

                </button>

            </div>


            {/* ERROR MESSAGE */}

            {error && (

                <div
                    className="notification-error"
                    role="alert"
                >
                    {error}
                </div>

            )}


            {/* PHONE NOTIFICATIONS */}

            <div className="push-settings">

                <div className="push-settings-icon">
                    🔔
                </div>

                <div className="push-settings-info">

                    <h3>Phone notifications</h3>

                    <p>

                        {permission === "denied"

                            ? "Allow notifications in your browser settings."

                            : permission === "unsupported"

                                ? "Push notifications are not supported in this browser."

                                : connected

                                    ? "Your device is connected for delivery and payment alerts."

                                    : "Receive delivery updates and reminders before your payment deadline."}

                    </p>

                    <span
                        className={
                            `push-permission ${permission}`
                        }
                    >

                        {permission === "denied"

                            ? "Blocked"

                            : permission === "unsupported"

                                ? "Unsupported"

                                : connected

                                    ? "Connected"

                                    : permission === "granted"

                                        ? "Permission allowed"

                                        : "Not enabled"}

                    </span>

                </div>

                <button
                    type="button"
                    className="enable-push-button"
                    disabled={
                        enabling ||
                        permission === "denied" ||
                        permission === "unsupported"
                    }
                    onClick={handleEnable}
                >

                    {enabling

                        ? "Connecting..."

                        : permission === "granted"

                            ? "Reconnect"

                            : "Enable"}

                </button>

            </div>


            {/* NOTIFICATION FILTERS */}

            <div className="notification-filters">

                {["All", "Unread", "Orders", "Payments"]
                    .map(item => (

                        <button
                            key={item}
                            type="button"
                            className={
                                filter === item
                                    ? "active"
                                    : ""
                            }
                            aria-pressed={filter === item}
                            onClick={() => setFilter(item)}
                        >

                            {item}

                            {item === "Unread" &&
                                unreadCount > 0 && (

                                    <span className="unread-count">
                                        {unreadCount}
                                    </span>

                                )}

                            {item === "Payments" &&
                                paymentCount > 0 && (

                                    <span className="unread-count">
                                        {paymentCount}
                                    </span>

                                )}

                        </button>

                    ))}

            </div>


            {/* EMPTY NOTIFICATIONS */}

            {!filteredNotes.length && (

                <div className="notifications-empty">

                    <div className="notification-empty-icon">

                        {filter === "Payments"
                            ? "₱"
                            : "🔔"}

                    </div>

                    <h3>

                        {filter === "Unread"

                            ? "You're all caught up"

                            : filter === "Payments"

                                ? "No payment notifications"

                                : "No notifications yet"}

                    </h3>

                    <p>

                        {filter === "Payments"

                            ? "Payment reminders and confirmations will appear here."

                            : filter === "Unread"

                                ? "You have no unread notifications."

                                : "Your order updates will appear here."}

                    </p>

                </div>

            )}


            {/* NOTIFICATION LIST */}

            <div className="notification-list">

                {filteredNotes.map(notification => {

                    const payment =
                        isPaymentNotification(
                            notification.message
                        );

                    return (

                        <article
                            key={notification._id}
                            className={`
                                notification-item
                                ${!notification.read
                                    ? "unread"
                                    : ""}
                                ${payment
                                    ? "payment-notification"
                                    : ""}
                            `}
                        >

                            <div className="notification-icon">

                                {getNotificationIcon(
                                    notification.message
                                )}

                            </div>


                            {/* NOTIFICATION CONTENT */}

                            <div className="notification-content">

                                <span className="notification-category">

                                    {payment

                                        ? "Payment update"

                                        : "Order update"}

                                </span>

                                <strong>
                                    {notification.message}
                                </strong>

                                <time dateTime={notification.createdAt}>

                                    {formatDate(
                                        notification.createdAt
                                    )}

                                </time>

                                <button
                                    type="button"
                                    className="notification-view-order"
                                    onClick={() =>
                                        T("My orders")
                                    }
                                >

                                    {payment

                                        ? "View payment details"

                                        : "View orders"}

                                </button>

                            </div>


                            {/* UNREAD INDICATOR */}

                            {!notification.read && (

                                <span
                                    className="notification-dot"
                                    aria-label="Unread notification"
                                />

                            )}

                        </article>

                    );

                })}

            </div>

        </section>

    );

}