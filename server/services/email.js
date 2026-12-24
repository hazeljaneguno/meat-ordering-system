
import { Resend } from "resend";

import User from "../models/User.js";

import { createEmailTemplate } from "./emailTemplates.js";


/* ========================================
   EMAIL CONFIGURATION
======================================== */

const API_KEY = (
    process.env.RESEND_API_KEY || ""
).trim();

const EMAIL_FROM = (
    process.env.EMAIL_FROM || ""
).trim();

const WEBSITE_URL = (
    process.env.WEBSITE_URL ||
    "https://meat-ordering-system.vercel.app"
).replace(/\/+$/, "");

export const emailReady = Boolean(
    API_KEY && EMAIL_FROM
);

const resend = emailReady
    ? new Resend(API_KEY)
    : null;


/* ========================================
   EMAIL STARTUP INFORMATION
======================================== */

console.log(
    emailReady
        ? "Email notifications configured"
        : "Email notifications disabled"
);

if (emailReady) {

    console.log("Email sender:", EMAIL_FROM);

    if (EMAIL_FROM.toLowerCase().includes("@resend.dev")) {

        console.warn(
            "[EMAIL] Using Resend testing domain. Sending to other customers may be restricted."
        );

    }

}


/* ========================================
   NOTIFICATION CATEGORIES
======================================== */

const categories = [

    "orderUpdates",

    "deliveryUpdates",

    "paymentReminders"

];


/* ========================================
   SEND EMAIL NOTIFICATION
======================================== */

export async function sendEmail(

    userId,

    subject,

    message,

    category = null

) {


    /* CHECK EMAIL CONFIGURATION */

    if (!emailReady) {

        console.warn(
            "[EMAIL] Skipped: Email service is not configured."
        );

        return false;

    }


    /* VALIDATE REQUEST */

    if (

        !userId ||

        typeof subject !== "string" ||

        !subject.trim() ||

        typeof message !== "string" ||

        !message.trim()

    ) {

        console.warn(
            "[EMAIL] Skipped: Invalid email request."
        );

        return false;

    }


    try {


        /* FIND CUSTOMER */

        const user = await User.findById(userId)

            .select(
                "name email emailVerified notifications"
            );


        /* CHECK CUSTOMER ACCOUNT */

        if (!user) {

            console.warn(
                "[EMAIL] Skipped: Customer account not found."
            );

            return false;

        }


        /* CHECK EMAIL ADDRESS */

        const email = String(user.email || "")
            .trim()
            .toLowerCase();

        if (
            !email ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {

            console.warn(
                "[EMAIL] Skipped: Invalid customer email."
            );

            return false;

        }


        /* CHECK EMAIL VERIFICATION */

        if (user.emailVerified !== true) {

            console.warn(
                "[EMAIL] Skipped: Customer email is not verified.",
                {
                    userId: String(user._id)
                }
            );

            return false;

        }


        /* CHECK EMAIL NOTIFICATION SETTINGS */

        if (user.notifications?.email === false) {

            console.warn(
                "[EMAIL] Skipped: Customer disabled email notifications."
            );

            return false;

        }


        /* CHECK NOTIFICATION CATEGORY */

        if (

            categories.includes(category) &&

            user.notifications?.[category] === false

        ) {

            console.warn(
                "[EMAIL] Skipped: Notification category disabled.",
                category
            );

            return false;

        }


        /* =================================
           CREATE PLAIN TEXT EMAIL
        ================================= */

        const text = [

            `Hello ${user.name || "Customer"},`,

            message.trim(),

            "Visit Fresh Meat Shop:",

            WEBSITE_URL,

            "Thank you for supporting our shop!",

            "Fresh Meat Shop",

            `Privacy Policy: ${WEBSITE_URL}/privacy`,

            `Terms of Service: ${WEBSITE_URL}/terms`

        ].join("\n\n");


        /* =================================
           GENERATE HTML EMAIL
        ================================= */

        const html = createEmailTemplate({

            name: user.name || "Customer",

            subject: subject.trim(),

            message: message.trim(),

            category

        });


        /* VALIDATE HTML TEMPLATE */

        if (
            typeof html !== "string" ||
            !html.trim()
        ) {

            throw new Error(
                "HTML email template is empty"
            );

        }


        /* EMAIL DEBUG INFORMATION */

        console.log("[EMAIL] Preparing notification:", {

            userId: String(user._id),

            category,

            emailVerified: user.emailVerified,

            htmlLength: html.length

        });


        /* =================================
           SEND EMAIL THROUGH RESEND
        ================================= */

        const { data, error } =
            await resend.emails.send({

                from: EMAIL_FROM,

                to: [email],

                subject: subject.trim(),

                text,

                html

            });


        /* HANDLE RESEND ERROR */

        if (error) {

            console.error("[EMAIL] Resend rejected request:", {

                name: error.name,

                message: error.message,

                statusCode: error.statusCode

            });

            return false;

        }


        /* VERIFY RESPONSE */

        if (!data?.id) {

            console.error(
                "[EMAIL] Resend returned no email ID."
            );

            return false;

        }


        /* EMAIL ACCEPTED BY RESEND */

        console.log("[EMAIL] Accepted by Resend:", {

            emailId: data.id,

            userId: String(user._id),

            category

        });

        return true;


    } catch (error) {

        console.error("[EMAIL] Notification failed:", {

            name: error.name,

            message: error.message

        });

        return false;

    }

}
