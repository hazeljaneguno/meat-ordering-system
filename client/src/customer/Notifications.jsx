import React, { useState, useEffect } from "react";

import { api } from "../services/api";

import "../styles/notifications.css";


/* ========================================
   NOTIFICATION ICON
======================================== */

function getNotificationIcon(message = "") {

    const text = message.toLowerCase();

    if (text.includes("arrived")) {
        return "📍";
    }

    if (
        text.includes("delivery") ||
        text.includes("on the way") ||
        text.includes("heading")
    ) {
        return "🚚";
    }

    if (
        text.includes("delivered") ||
        text.includes("completed") ||
        text.includes("confirmed")
    ) {
        return "✓";
    }

    if (
        text.includes("preparing") ||
        text.includes("packed")
    ) {
        return "📦";
    }

    return "🔔";

}


/* ========================================
   FORMAT NOTIFICATION DATE
======================================== */

function formatDate(value) {

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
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

    /* ====================================
       NOTIFICATION STATE
    ==================================== */

    const [filter, setFilter] = useState("All");

    const [enabling, setEnabling] = useState(false);

    const [marking, setMarking] = useState(false);

    const [permission, setPermission] = useState(
        typeof Notification !== "undefined"
            ? Notification.permission
            : "unsupported"
    );


    /* ====================================
       CHECK NOTIFICATION PERMISSION
    ==================================== */

    useEffect(() => {

        function checkPermission() {

            setPermission(
                typeof Notification !== "undefined"
                    ? Notification.permission
                    : "unsupported"
            );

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
       UNREAD NOTIFICATION COUNT
    ==================================== */

    const unreadCount = notes.filter(
        notification => !notification.read
    ).length;


    /* ====================================
       FILTER NOTIFICATIONS
    ==================================== */

    const filteredNotes = notes

        .filter(notification =>

            filter === "Unread"
                ? !notification.read
                : true

        )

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

        try {

            // App.jsx already handles API errors

            await enable();

        } finally {

            setEnabling(false);

            setPermission(
                typeof Notification !== "undefined"
                    ? Notification.permission
                    : "unsupported"
            );

        }

    }


    /* ====================================
       MARK ALL NOTIFICATIONS AS READ
    ==================================== */

    async function markAllRead() {

        if (marking || unreadCount === 0) {
            return;
        }

        setMarking(true);

        try {

            await run(async () => {

                await api(
                    "/notifications/read",
                    "POST"
                );

                await refresh();

            });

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
       REQUIRE AUTHENTICATION
    ==================================== */

    if (!user) {

        return (

            <section className="notifications-empty">

                <div className="notification-empty-icon">
                    🔔
                </div>

                <h2>Notifications</h2>

                <p>
                    Sign in to receive order and
                    delivery notifications.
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
       NOTIFICATIONS INTERFACE
    ==================================== */

    return (

        <section className="notifications-page">

            {/* PAGE HEADER */}

            <div className="notifications-heading">

                <div>

                    <h2>Notifications</h2>

                    <p>
                        Stay updated with your orders
                        and Sunday deliveries.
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


            {/* PHONE NOTIFICATIONS */}

            <div className="push-settings">

                <div className="push-settings-icon">
                    🔔
                </div>

                <div className="push-settings-info">

                    <h3>Phone notifications</h3>

                    <p>

                        {permission === "granted"

                            ? "Notification permission is allowed. Enable or reconnect delivery alerts below."

                            : permission === "denied"

                                ? "Notifications are blocked. Allow them in your browser settings."

                                : permission === "unsupported"

                                    ? "Push notifications are not supported in this browser."

                                    : "Receive alerts when your order is on the way to your house."}

                    </p>

                    <span
                        className={
                            `push-permission ${permission}`
                        }
                    >

                        {permission === "granted"

                            ? "Permission allowed"

                            : permission === "denied"

                                ? "Blocked"

                                : permission === "unsupported"

                                    ? "Unsupported"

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


            {/* NOTIFICATION FILTER */}

            <div className="notification-filters">

                <button
                    type="button"
                    className={
                        filter === "All"
                            ? "active"
                            : ""
                    }
                    onClick={() => setFilter("All")}
                >

                    All

                </button>

                <button
                    type="button"
                    className={
                        filter === "Unread"
                            ? "active"
                            : ""
                    }
                    onClick={() => setFilter("Unread")}
                >

                    Unread

                    {unreadCount > 0 && (

                        <span className="unread-count">
                            {unreadCount}
                        </span>

                    )}

                </button>

            </div>


            {/* EMPTY NOTIFICATIONS */}

            {filteredNotes.length === 0 && (

                <div className="notifications-empty">

                    <div className="notification-empty-icon">
                        🔔
                    </div>

                    <h3>

                        {filter === "Unread"
                            ? "You're all caught up"
                            : "No notifications yet"}

                    </h3>

                    <p>

                        {filter === "Unread"
                            ? "You have no unread notifications."
                            : "Your order and delivery updates will appear here."}

                    </p>

                </div>

            )}


            {/* NOTIFICATION LIST */}

            <div className="notification-list">

                {filteredNotes.map(notification => (

                    <article
                        key={notification._id}
                        className={
                            `notification-item ${
                                !notification.read
                                    ? "unread"
                                    : ""
                            }`
                        }
                    >

                        {/* NOTIFICATION ICON */}

                        <div className="notification-icon">

                            {getNotificationIcon(
                                notification.message
                            )}

                        </div>


                        {/* NOTIFICATION MESSAGE */}

                        <div className="notification-content">

                            <strong>

                                {notification.message}

                            </strong>

                            <time dateTime={notification.createdAt}>

                                {formatDate(
                                    notification.createdAt
                                )}

                            </time>

                        </div>


                        {/* UNREAD INDICATOR */}

                        {!notification.read && (

                            <span
                                className="notification-dot"
                                aria-label="Unread notification"
                            />

                        )}

                    </article>

                ))}

            </div>

        </section>

    );

}