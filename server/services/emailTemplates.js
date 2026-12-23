/* ========================================
   EMAIL TEMPLATE CONFIGURATION
======================================== */

const WEBSITE_URL =
    "https://meat-ordering-system.vercel.app";


/* ========================================
   PROTECT HTML CONTENT
======================================== */

function escapeHtml(value) {

    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

}


/* ========================================
   EMAIL CATEGORY DESIGN
======================================== */

function getDesign(category) {

    switch (category) {

        case "orderUpdates":

            return {
                icon: "📦",
                label: "Order update"
            };

        case "deliveryUpdates":

            return {
                icon: "🚚",
                label: "Delivery update"
            };

        case "paymentReminders":

            return {
                icon: "₱",
                label: "Payment update"
            };

        default:

            return {
                icon: "🔔",
                label: "Notification"
            };

    }

}


/* ========================================
   CREATE HTML EMAIL TEMPLATE
======================================== */

export function createEmailTemplate({

    name,

    subject,

    message,

    category

}) {

    const design = getDesign(category);

    const safeName = escapeHtml(
        name || "Customer"
    );

    const safeSubject = escapeHtml(subject);

    const safeMessage = escapeHtml(message)
        .replace(/\r?\n/g, "<br>");

    return `

<!DOCTYPE html>

<html lang="en">

<head>

    <meta charset="UTF-8">

    <meta
        name="viewport"
        content="width=device-width, initial-scale=1"
    >

    <title>${safeSubject}</title>

</head>

<body style="
    margin:0;
    padding:0;
    background:#f3f4f6;
    font-family:Arial,Helvetica,sans-serif;
    color:#333333;
">

<table
    role="presentation"
    width="100%"
    cellspacing="0"
    cellpadding="0"
    style="background:#f3f4f6;"
>

<tr>

<td align="center" style="padding:24px 12px;">

    <table
        role="presentation"
        width="100%"
        cellspacing="0"
        cellpadding="0"
        style="
            max-width:600px;
            background:#ffffff;
            border:1px solid #e5e7eb;
            border-radius:16px;
        "
    >

        <!-- SHOP HEADER -->
<!-- =====================================
     SHOP HEADER
====================================== -->

<tr>

    <td align="center" style="
        padding:28px 20px;
        background:#991b1b;
        color:#ffffff;
        border-radius:16px 16px 0 0;
    ">

        <!-- SHOP LOGO -->

        <img
            src="${WEBSITE_URL}/logo.png"
            alt="Fresh Meat Shop"
            width="160"
            style="
                display:block;
                width:160px;
                max-width:100%;
                height:auto;
                margin:0 auto 16px;
                border:0;
                border-radius:10px;
            "
        >


        <!-- SHOP NAME -->

        <h1 style="
            margin:0;
            color:#ffffff;
            font-size:28px;
            font-weight:bold;
            line-height:1.4;
        ">
            Fresh Meat Shop
        </h1>


        <!-- SHOP DESCRIPTION -->

        <p style="
            margin:8px 0 0;
            font-size:13px;
            line-height:1.5;
            color:#ffedd5;
        ">
            Fresh meat · Sunday deliveries
        </p>

    </td>

</tr>


        <!-- EMAIL CONTENT -->

        <tr>

            <td style="
                padding:32px 24px;
                font-size:15px;
                line-height:1.8;
            ">

                <div style="
                    text-align:center;
                    font-size:36px;
                    margin-bottom:16px;
                ">
                    ${design.icon}
                </div>

                <h2 style="
                    margin:0 0 24px;
                    text-align:center;
                    color:#991b1b;
                    font-size:23px;
                    line-height:1.4;
                ">
                    ${safeSubject}
                </h2>

                <p>
                    Hello <strong>${safeName}</strong>,
                </p>


                <!-- NOTIFICATION MESSAGE -->

                <table
                    role="presentation"
                    width="100%"
                    cellspacing="0"
                    cellpadding="0"
                    style="
                        background:#fff7ed;
                        border-left:4px solid #991b1b;
                        border-radius:8px;
                        margin:20px 0;
                    "
                >

                    <tr>

                        <td style="padding:20px;">

                            <p style="
                                margin:0 0 10px;
                                font-size:12px;
                                font-weight:bold;
                                color:#991b1b;
                                text-transform:uppercase;
                            ">
                                ${design.label}
                            </p>

                            <p style="
                                margin:0;
                                line-height:1.8;
                                color:#333333;
                            ">
                                ${safeMessage}
                            </p>

                        </td>

                    </tr>

                </table>


                <p>
                    Visit our website to view your
                    orders, delivery status and
                    payment information.
                </p>


                <!-- WEBSITE BUTTON -->

                <table
                    role="presentation"
                    width="100%"
                    cellspacing="0"
                    cellpadding="0"
                >

                    <tr>

                        <td align="center"
                            style="padding:20px 0 30px;"
                        >

                            <a
                                href="${WEBSITE_URL}/"
                                style="
                                    display:inline-block;
                                    padding:14px 28px;
                                    background:#991b1b;
                                    color:#ffffff;
                                    border-radius:8px;
                                    text-decoration:none;
                                    font-size:15px;
                                    font-weight:bold;
                                "
                            >
                                View my orders
                            </a>

                        </td>

                    </tr>

                </table>


                <p>
                    Thank you for supporting our shop!
                </p>

                <p style="
                    font-weight:bold;
                    color:#991b1b;
                ">
                    Fresh Meat Shop
                </p>

            </td>

        </tr>


        <!-- EMAIL FOOTER -->

        <tr>

            <td align="center" style="
                padding:24px 20px;
                background:#fafafa;
                border-top:1px solid #e5e7eb;
                border-radius:0 0 16px 16px;
                font-size:12px;
                color:#777777;
                line-height:1.8;
            ">

                <p>
                    This is an automated notification
                    regarding your Fresh Meat Shop account.
                </p>

                <p>

                    <a
                        href="${WEBSITE_URL}/privacy"
                        style="color:#991b1b;"
                    >
                        Privacy Policy
                    </a>

                    &nbsp; | &nbsp;

                    <a
                        href="${WEBSITE_URL}/terms"
                        style="color:#991b1b;"
                    >
                        Terms of Service
                    </a>

                </p>

                <p>
                    © ${new Date().getFullYear()}
                    Fresh Meat Shop.
                    All rights reserved.
                </p>

            </td>

        </tr>

    </table>

</td>

</tr>

</table>

</body>

</html>

    `;

}