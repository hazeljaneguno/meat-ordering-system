import { Resend } from "resend";

import User from "../models/User.js";

import { createEmailTemplate } from "./emailTemplates.js";
/* =========================================
   EMAIL CONFIGURATION
========================================= */

const API_KEY = (
    process.env.RESEND_API_KEY || ""
).trim();

const EMAIL_FROM = (
    process.env.EMAIL_FROM || ""
).trim();

const WEBSITE_URL =
    "https://meat-ordering-system.vercel.app";

export const emailReady = Boolean(
    API_KEY && EMAIL_FROM
);

const resend = emailReady
    ? new Resend(API_KEY)
    : null;

console.log(
    emailReady
        ? "Email notifications configured"
        : "Email notifications disabled"
);


/* =========================================
   NOTIFICATION CATEGORIES
========================================= */

const categories = [

    "orderUpdates",

    "deliveryUpdates",

    "paymentReminders"

];


/* =========================================
   SEND EMAIL NOTIFICATION
========================================= */

export async function sendEmail(

    userId,

    subject,

    message,

    category = null

) {

    /* CHECK EMAIL CONFIGURATION */

    if (!emailReady) {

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

        return false;

    }


    try {

        /* FIND CUSTOMER */

        const user = await User.findById(userId)

            .select(
                "name email emailVerified notifications"
            );


        /* CHECK EMAIL ADDRESS */

        if (!user?.email) {

            return false;

        }


        /* REQUIRE VERIFIED EMAIL */

        if (user.emailVerified !== true) {

            return false;

        }


        /* CHECK EMAIL NOTIFICATION SETTINGS */

        if (user.notifications?.email === false) {

            return false;

        }


        /* CHECK NOTIFICATION CATEGORY */

        if (
            categories.includes(category) &&
            user.notifications?.[category] === false
        ) {

            return false;

        }


        /* CREATE EMAIL MESSAGE */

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


/* =========================================
   GENERATE HTML EMAIL
========================================= */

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

    throw new Error("HTML email template is empty");

}


/* EMAIL DEBUG INFORMATION */

console.log("Preparing HTML email:", {

    subject: subject.trim(),

    category,

    htmlLength: html.length,

    hasLogo: html.includes("/logo.png")

});


/* =========================================
   SEND EMAIL
========================================= */

const { data, error } = await resend.emails.send({

    from: EMAIL_FROM,

    to: [user.email],

    subject: subject.trim(),

    text,

    html

});


        /* HANDLE EMAIL ERROR */

        if (error) {

            console.error(

                "Email sending failed:",

                error.name

            );

            return false;

        }


        /* EMAIL ACCEPTED BY RESEND */

        console.log(

            "Email accepted:",

            data?.id

        );

        return true;


    } catch (error) {

        console.error(

            "Email notification failed:",

            error.name

        );

        return false;

    }

}