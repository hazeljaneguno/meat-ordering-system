import push from "web-push";


/* =========================================
   ENVIRONMENT CONFIGURATION
========================================= */

const {
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY,
    VAPID_SUBJECT
} = process.env;


/* =========================================
   CHECK NOTIFICATION CONFIGURATION
========================================= */

export let pushReady = false;


/* =========================================
   INITIALIZE WEB PUSH
========================================= */

if (
    VAPID_PUBLIC_KEY &&
    VAPID_PRIVATE_KEY &&
    VAPID_SUBJECT
) {
    try {

        push.setVapidDetails(
            VAPID_SUBJECT,
            VAPID_PUBLIC_KEY,
            VAPID_PRIVATE_KEY
        );

        pushReady = true;

        console.log("Web Push notifications enabled");

    } catch (error) {

        console.error(
            "Web Push configuration failed:",
            error.message
        );

    }
} else {

    console.warn(
        "Web Push disabled: Missing VAPID environment variables"
    );

}


/* =========================================
   EXPORT WEB PUSH
========================================= */

export { push };