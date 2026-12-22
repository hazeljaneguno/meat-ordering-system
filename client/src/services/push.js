import { api } from "./api";


/* =========================================
   CHECK DEVICE SUPPORT
========================================= */

export function isPushSupported() {
    return (
        window.isSecureContext &&
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window
    );
}


/* =========================================
   CONVERT VAPID PUBLIC KEY
========================================= */

function convertVapidKey(key) {

    const padding = "=".repeat(
        (4 - key.length % 4) % 4
    );

    const base64 = (key + padding)
        .replace(/-/g, "+")
        .replace(/_/g, "/");

    const rawData = window.atob(base64);

    return Uint8Array.from(
        rawData,
        character => character.charCodeAt(0)
    );
}


/* =========================================
   ENABLE PUSH NOTIFICATIONS
========================================= */

export async function enable(E) {

    if (!isPushSupported()) {
        throw new Error(
            "Push notifications are not supported on this device."
        );
    }

    if (Notification.permission === "denied") {
        throw new Error(
            "Notifications are blocked. Enable them in your browser settings."
        );
    }

    // Request notification permission

    const permission =
        await Notification.requestPermission();

    if (permission !== "granted") {
        throw new Error(
            "Notification permission was not granted."
        );
    }

    // Get public key from Render backend

    const { key } = await api("/push/key");

    if (!key) {
        throw new Error(
            "Push notifications are not configured on the server."
        );
    }

    // Register service worker

    await navigator.serviceWorker.register("/sw.js");

    const registration =
        await navigator.serviceWorker.ready;

    // Check existing subscription

    let subscription =
        await registration.pushManager.getSubscription();

    // Create subscription if needed

    if (!subscription) {

        subscription =
            await registration.pushManager.subscribe({

                userVisibleOnly: true,

                applicationServerKey:
                    convertVapidKey(key)

            });

    }

    // Save subscription to MongoDB through backend

    await api(
        "/push/subscribe",
        "POST",
        subscription.toJSON()
    );

    // Display success message

    if (typeof E === "function") {
        E("Notifications enabled");
    }

    return subscription;
}