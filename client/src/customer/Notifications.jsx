
import React, {
    useState,
    useEffect,
    useRef
} from "react";

import { api, session } from "../services/api";

import { isPushSupported } from "../services/push";

import "../styles/notifications.css";


/* ========================================
   NOTIFICATION CONFIGURATION
========================================= */

const FILTERS = [
    "All",
    "Unread",
    "Orders",
    "Payments"
];

const EMAIL_OPTIONS = [

    {
        key: "orderUpdates",
        title: "Order updates",
        description:
            "Order placement, confirmation and preparation."
    },

    {
        key: "deliveryUpdates",
        title: "Delivery updates",
        description:
            "Delivery progress and arrival."
    },

    {
        key: "paymentReminders",
        title: "Payment reminders",
        description:
            "Payment deadlines and unpaid balances."
    }

];


/* ========================================
   NOTIFICATION CATEGORY
========================================= */

function isPaymentNotification(message = "") {

    return /payment|balance|unpaid|overdue|fully paid|credit/i
        .test(String(message || ""));

}


/* ========================================
   NOTIFICATION ICON
========================================= */

function getNotificationIcon(message = "") {

    const text = String(message || "")
        .toLowerCase();

    if (
        text.includes("payment received") ||
        text.includes("fully paid") ||
        text.includes("fully settled") ||
        text.includes("payment has been received")
    ) {

        return "✓";

    }

    if (
        text.includes("overdue") ||
        text.includes("was due")
    ) {

        return "⚠";

    }

    if (isPaymentNotification(message)) {

        return "₱";

    }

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
========================================= */

function formatDate(value) {

    if (!value) return "";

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
========================================= */

function getPermission() {

    if (
        typeof window === "undefined" ||
        !isPushSupported() ||
        !("Notification" in window)
    ) {

        return "unsupported";

    }

    return window.Notification.permission;

}


/* ========================================
   NOTIFICATION SWITCH
========================================= */

function NotificationSwitch({

    label,

    checked,

    disabled = false,

    onChange

}) {

    return (

        <button

            type="button"

            role="switch"

            aria-label={label}

            aria-checked={checked}

            className={
                `notification-switch ${
                    checked ? "active" : ""
                }`
            }

            disabled={disabled}

            onClick={() => onChange(!checked)}

        >

            <span />

        </button>

    );

}


/* ========================================
   NOTIFICATIONS COMPONENT
========================================= */

export default function Notifications({

    user,

    tab,

    T,

    notes = [],

    refresh,

    enable

}) {

    /* =====================================
       AUTHENTICATION
    ===================================== */

    const token = session?.token || "";

    const loggedIn = Boolean(
        user && token
    );

    const activePage =
        tab === "Notifications";


    /* =====================================
       NOTIFICATION STATE
    ===================================== */

    const [filter, setFilter] =
        useState("All");

    const [enabling, setEnabling] =
        useState(false);

    const [marking, setMarking] =
        useState(false);

    const [connected, setConnected] =
        useState(false);

    const [error, setError] =
        useState("");

    const [permission, setPermission] =
        useState(getPermission);


    /* =====================================
       EMAIL SETTINGS STATE
    ===================================== */

    const [settings, setSettings] =
        useState(null);

    const [emailAddress, setEmailAddress] =
        useState("");

    const [emailVerified, setEmailVerified] =
        useState(false);

    const [loadingSettings, setLoadingSettings] =
        useState(false);

    const [savingSettings, setSavingSettings] =
        useState(false);

    const [settingsError, setSettingsError] =
        useState("");

    const [reloadSettings, setReloadSettings] =
        useState(0);

    const savingRef = useRef(false);

    const requestVersion = useRef(0);


    /* =====================================
       CHECK BROWSER PERMISSION
    ===================================== */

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


    /* =====================================
       RESET WHEN ACCOUNT CHANGES
    ===================================== */

    useEffect(() => {

        setFilter("All");

        setConnected(false);

        setError("");

        setSettingsError("");

        setSettings(null);

        setEmailAddress("");

        setEmailVerified(false);

        setSavingSettings(false);

        setEnabling(false);

        setMarking(false);

        savingRef.current = false;

    }, [token]);


    /* =====================================
       LOAD NOTIFICATION SETTINGS
    ===================================== */

    useEffect(() => {

        let cancelled = false;

        const version = ++requestVersion.current;

        setSettings(null);

        setEmailAddress("");

        setEmailVerified(false);

        setSettingsError("");

        setSavingSettings(false);

        savingRef.current = false;

        if (!loggedIn || !activePage) {

            setLoadingSettings(false);

            return;

        }

        async function loadSettings() {

            setLoadingSettings(true);

            try {

                const data = await api(
                    "/notifications/settings"
                );

                if (
                    cancelled ||
                    version !== requestVersion.current ||
                    session?.token !== token
                ) {

                    return;

                }

                if (!data?.settings) {

                    throw new Error(
                        "Invalid notification settings response."
                    );

                }

                setSettings(data.settings);

                setEmailAddress(
                    data.emailAddress || ""
                );

                setEmailVerified(
                    data.emailVerified === true
                );

            } catch (error) {

                if (
                    cancelled ||
                    version !== requestVersion.current
                ) {

                    return;

                }

                if (error.status === 401) {

                    setSettingsError(
                        "Please sign in again to load your settings."
                    );

                } else if (error.status === 404) {

                    setSettingsError(
                        "Notification settings are not available on the server yet."
                    );

                } else {

                    setSettingsError(
                        error.message ||
                        "Unable to load notification settings."
                    );

                }

            } finally {

                if (
                    !cancelled &&
                    version === requestVersion.current
                ) {

                    setLoadingSettings(false);

                }

            }

        }

        loadSettings();

        return () => {

            cancelled = true;

            requestVersion.current++;

        };

    }, [

        token,

        loggedIn,

        activePage,

        reloadSettings

    ]);


    /* =====================================
       UPDATE NOTIFICATION SETTINGS
    ===================================== */

    async function updateSetting(key, value) {

        if (
            !loggedIn ||
            session?.token !== token ||
            !settings ||
            savingRef.current
        ) {

            return;

        }

        if (
            ![
                "email",
                "orderUpdates",
                "deliveryUpdates",
                "paymentReminders"
            ].includes(key)
        ) {

            return;

        }

        if (typeof value !== "boolean") {

            return;

        }

        const version = requestVersion.current;

        savingRef.current = true;

        setSavingSettings(true);

        setSettingsError("");

        try {

            const data = await api(

                "/notifications/settings",

                "PATCH",

                {
                    [key]: value
                }

            );

            if (
                version !== requestVersion.current ||
                session?.token !== token
            ) {

                return;

            }

            if (!data?.settings) {

                throw new Error(
                    "Invalid notification settings response."
                );

            }

            setSettings(data.settings);

            setEmailAddress(
                data.emailAddress || ""
            );

            setEmailVerified(
                data.emailVerified === true
            );

        } catch (error) {

            if (
                version !== requestVersion.current
            ) {

                return;

            }

            setSettingsError(

                error.status === 401

                    ? "Please sign in again to save your settings."

                    : error.message ||
                        "Unable to save notification settings."

            );

        } finally {

            if (
                version === requestVersion.current
            ) {

                savingRef.current = false;

                setSavingSettings(false);

            }

        }

    }


    /* =====================================
       SAFE NOTIFICATION LIST
    ===================================== */

    const notificationList =
        Array.isArray(notes)

            ? notes.filter(
                note => note && typeof note === "object"
            )

            : [];


    /* =====================================
       NOTIFICATION COUNTS
    ===================================== */

    const unreadCount =
        notificationList.filter(

            note => !note.read

        ).length;

    const paymentCount =
        notificationList.filter(

            note => isPaymentNotification(
                note.message
            )

        ).length;


    /* =====================================
       FILTER NOTIFICATIONS
    ===================================== */

    const filteredNotes = notificationList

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

            (new Date(b.createdAt).getTime() || 0) -

            (new Date(a.createdAt).getTime() || 0)

        );


    /* =====================================
       ENABLE PHONE NOTIFICATIONS
    ===================================== */

    async function handleEnable() {

        if (
            enabling ||
            !loggedIn ||
            session?.token !== token
        ) {

            return;

        }

        if (typeof enable !== "function") {

            setError(
                "Phone notification service is unavailable."
            );

            return;

        }

        setEnabling(true);

        setError("");

        try {

            const result = await enable();

            if (session?.token !== token) return;

            if (
                result === false ||
                getPermission() !== "granted"
            ) {

                throw new Error(
                    "Phone notifications were not enabled."
                );

            }

            setConnected(true);

        } catch (error) {

            if (session?.token !== token) return;

            setConnected(false);

            setError(

                error.status === 401

                    ? "Please sign in again."

                    : error.message ||
                        "Unable to enable notifications."

            );

        } finally {

            if (session?.token === token) {

                setEnabling(false);

                setPermission(getPermission());

            }

        }

    }


    /* =====================================
       MARK ALL NOTIFICATIONS AS READ
    ===================================== */

    async function markAllRead() {

        if (
            marking ||
            !unreadCount ||
            !loggedIn ||
            session?.token !== token
        ) {

            return;

        }

        setMarking(true);

        setError("");

        try {

            await api(

                "/notifications/read",

                "POST"

            );

            if (session?.token !== token) return;

            if (typeof refresh === "function") {

                await refresh();

            }

        } catch (error) {

            if (session?.token !== token) return;

            setError(

                error.status === 401

                    ? "Please sign in again."

                    : error.message ||
                        "Unable to update notifications."

            );

        } finally {

            if (session?.token === token) {

                setMarking(false);

            }

        }

    }


    /* =====================================
       CHECK ACTIVE PAGE
    ===================================== */

    if (!activePage) {

        return null;

    }


    /* =====================================
       REQUIRE LOGIN
    ===================================== */

    if (!loggedIn) {

        return (

            <section className="notifications-empty">

                <div className="notification-empty-icon">

                    🔔

                </div>

                <h2>Notifications</h2>

                <p>
                    Sign in to receive order updates,
                    delivery notifications and payment
                    reminders.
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


    /* =====================================
       NOTIFICATION INTERFACE
    ===================================== */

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

                    disabled={
                        marking || !unreadCount
                    }

                    onClick={markAllRead}

                >

                    {marking

                        ? "Updating..."

                        : "Mark all as read"}

                </button>

            </div>


            {/* GENERAL ERROR */}

            {error && (

                <div

                    className="notification-error"

                    role="alert"

                >

                    {error}

                </div>

            )}


            {/* =================================
                EMAIL NOTIFICATION SETTINGS
            ================================= */}

            <div className="email-settings">

                <div className="email-settings-heading">

                    <div className="email-settings-icon">

                        ✉

                    </div>

                    <div className="email-settings-info">

                        <h3>Email notifications</h3>

                        <p>
                            Receive order updates,
                            delivery notifications
                            and payment reminders
                            through your email.
                        </p>

                        {emailAddress && (

                            <span className="notification-email-address">

                                {emailAddress}

                            </span>

                        )}

                        {settings && (

                            <span className={

                                `email-verification ${
                                    emailVerified

                                        ? "verified"

                                        : "unverified"
                                }`

                            }>

                                {emailVerified

                                    ? "✓ Verified email"

                                    : "Email not verified"}

                            </span>

                        )}

                    </div>

                    <NotificationSwitch

                        label="Email notifications"

                        checked={
                            settings?.email === true
                        }

                        disabled={

                            loadingSettings ||

                            savingSettings ||

                            !settings ||

                            (!emailVerified &&
                                !settings?.email)

                        }

                        onChange={value =>

                            updateSetting(
                                "email",
                                value
                            )

                        }

                    />

                </div>


                {/* SETTINGS LOADING */}

                {loadingSettings && (

                    <p className="notification-settings-loading">

                        Loading notification settings...

                    </p>

                )}


                {/* SETTINGS ERROR */}

                {settingsError && (

                    <div

                        className="notification-error"

                        role="alert"

                    >

                        <p>{settingsError}</p>

                        <button

                            type="button"

                            className="notification-retry-button"

                            disabled={
                                loadingSettings ||
                                savingSettings
                            }

                            onClick={() => {

                                if (!session?.token) {

                                    T("Login");

                                    return;

                                }

                                setReloadSettings(
                                    value => value + 1
                                );

                            }}

                        >

                            Try again

                        </button>

                    </div>

                )}


                {/* UNVERIFIED EMAIL */}

                {settings && !emailVerified && (

                    <p className="notification-email-warning">

                        Email delivery requires a verified
                        email address. Your preferences
                        can still be saved.

                    </p>

                )}


                {/* EMAIL CATEGORIES */}

                {settings?.email && (

                    <div className="email-notification-options">

                        {EMAIL_OPTIONS.map(item => (

                            <div

                                key={item.key}

                                className="notification-setting-row"

                            >

                                <div>

                                    <h4>{item.title}</h4>

                                    <p>
                                        {item.description}
                                    </p>

                                </div>

                                <NotificationSwitch

                                    label={item.title}

                                    checked={
                                        settings[item.key] === true
                                    }

                                    disabled={savingSettings}

                                    onChange={value =>

                                        updateSetting(
                                            item.key,
                                            value
                                        )

                                    }

                                />

                            </div>

                        ))}

                    </div>

                )}


                {/* SAVING STATUS */}

                {savingSettings && (

                    <p

                        className="notification-settings-loading"

                        role="status"

                    >

                        Saving preferences...

                    </p>

                )}

            </div>


            {/* =================================
                PHONE NOTIFICATIONS
            ================================= */}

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

                    <span className={

                        `push-permission ${permission}`

                    }>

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


            {/* =================================
                NOTIFICATION FILTERS
            ================================= */}

            <div className="notification-filters">

                {FILTERS.map(item => (

                    <button

                        key={item}

                        type="button"

                        className={
                            filter === item
                                ? "active"
                                : ""
                        }

                        aria-pressed={
                            filter === item
                        }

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


            {/* =================================
                EMPTY NOTIFICATIONS
            ================================= */}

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


            {/* =================================
                NOTIFICATION LIST
            ================================= */}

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

                            {/* NOTIFICATION ICON */}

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
