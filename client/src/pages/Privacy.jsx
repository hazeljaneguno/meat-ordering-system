import React from "react";

import Footer from "../components/Footer";

import "../styles/legal.css";


/* ========================================
   PRIVACY POLICY
======================================== */

export default function Privacy() {

    return (

        <>

            <main className="legal-page">

                <a href="/" className="legal-back">
                    ← Back to Fresh Meat Shop
                </a>


                {/* PAGE HEADING */}

                <header className="legal-heading">

                    <span>Fresh Meat Shop</span>

                    <h1>Privacy Policy</h1>

                    <p>Effective date: December 22, 2026</p>

                </header>


                {/* INTRODUCTION */}

                <section>

                    <h2>1. Introduction</h2>

                    <p>
                        Fresh Meat Shop respects your privacy.
                        This Privacy Policy explains how we collect,
                        use, store, share and protect your personal
                        information when you use our online
                        meat ordering website.
                    </p>

                    <p>
                        This policy applies to customers who register
                        using an email address and password or
                        sign in using their Google account.
                    </p>

                </section>


                {/* INFORMATION COLLECTION */}

                <section>

                    <h2>2. Information We Collect</h2>

                    <ul>
                        <li>Full name and email address.</li>

                        <li>Hashed passwords for email-based accounts.</li>

                        <li>Google account identifier and profile picture.</li>

                        <li>Google email verification status.</li>

                        <li>Contact number and delivery address.</li>

                        <li>Selected delivery location.</li>

                        <li>Order history and purchased products.</li>

                        <li>Payment records and outstanding balances.</li>

                        <li>Push notification subscription information.</li>
                    </ul>

                </section>


                {/* GOOGLE AUTHENTICATION */}

                <section>

                    <h2>3. Google Sign-In and Google User Data</h2>

                    <p>
                        Customers may sign in using their existing
                        Google accounts through Google Sign-In.
                    </p>

                    <p>
                        When you choose Google Sign-In, we receive
                        basic account information authorized by Google,
                        including:
                    </p>

                    <ul>
                        <li>Your Google account identifier.</li>

                        <li>Your name.</li>

                        <li>Your email address.</li>

                        <li>Your email verification status.</li>

                        <li>Your profile picture, when available.</li>
                    </ul>

                    <p>
                        This information is used to verify your
                        identity, create or identify your customer
                        account, and provide account functionality.
                    </p>

                    <p>
                        We do not request access to your Gmail
                        messages, Google Drive files, contacts,
                        calendars or Google account password.
                    </p>

                    <p>
                        Google authentication information is not
                        used for advertising or unrelated profiling.
                    </p>

                    <p>
                        Our use of information received from Google
                        APIs adheres to the{" "}

                        <a
                            href="https://developers.google.com/terms/api-services-user-data-policy"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Google API Services User Data Policy
                        </a>

                        , including applicable Limited Use
                        requirements.
                    </p>

                </section>


                {/* DATA USAGE */}

                <section>

                    <h2>4. How We Use Your Information</h2>

                    <p>
                        We use customer information for the
                        following purposes:
                    </p>

                    <ul>
                        <li>Create and manage customer accounts.</li>

                        <li>Authenticate customers securely.</li>

                        <li>Process and fulfill customer orders.</li>

                        <li>Save delivery information for future orders.</li>

                        <li>Coordinate Sunday deliveries.</li>

                        <li>Track received and outstanding payments.</li>

                        <li>Send delivery updates and payment reminders.</li>

                        <li>Respond to customer concerns.</li>

                        <li>Maintain website security and functionality.</li>

                        <li>Comply with applicable legal requirements.</li>
                    </ul>

                </section>


                {/* PAYMENT INFORMATION */}

                <section>

                    <h2>5. Payment Information</h2>

                    <p>
                        Fresh Meat Shop records cash payments,
                        approved deferred payments, partial
                        payments and outstanding balances.
                    </p>

                    <p>
                        Customers approved for one-week payment
                        arrangements may receive notifications
                        about their payment deadlines.
                    </p>

                    <p>
                        Our current system does not collect
                        credit card details, online banking
                        credentials or electronic wallet passwords.
                    </p>

                </section>


                {/* DATA SHARING */}

                <section>

                    <h2>6. Data Sharing and Service Providers</h2>

                    <p>
                        Customer information may be processed by
                        third-party service providers necessary
                        to operate our website.
                    </p>

                    <ul>

                        <li>
                            <strong>Google:</strong> Customer
                            authentication through Google Sign-In.
                        </li>

                        <li>
                            <strong>MongoDB:</strong> Database
                            storage for customer accounts,
                            orders and payment records.
                        </li>

                        <li>
                            <strong>Render:</strong> Backend
                            hosting and application services.
                        </li>

                        <li>
                            <strong>Vercel:</strong> Frontend
                            website hosting.
                        </li>

                        <li>
                            <strong>Browser push services:</strong>
                            Delivery of authorized notifications.
                        </li>

                        <li>
    <strong>Resend:</strong> Transactional email
    delivery for order confirmations, delivery
    updates, payment confirmations and
    payment reminders.
</li>
                    </ul>

                    <p>
                        Authorized shop personnel may access
                        customer information as necessary to
                        prepare orders, arrange deliveries,
                        record payments and provide support.
                    </p>

                    <p>
                        We do not sell customer personal information
                        or Google account information.
                    </p>

                    <p>
                        Information may also be disclosed when
                        required by applicable law or necessary
                        to protect legitimate legal rights.
                    </p>

                </section>


                {/* NOTIFICATIONS */}

                <section>

                    <h2>7. Notifications</h2>

                    <p>
                        With your permission, we may send
                        browser and device notifications about:
                    </p>

                    <ul>
                        <li>Order confirmations.</li>

                        <li>Product preparation.</li>

                        <li>Delivery progress.</li>

                        <li>Completed deliveries.</li>

                        <li>Outstanding payment balances.</li>

                        <li>Upcoming payment deadlines.</li>

                        <li>Overdue payment reminders.</li>

                        <li>Payment confirmations.</li>
                    </ul>

                    <p>
                        You may disable push notifications
                        through your browser or device settings.
                    </p>

                    <p>
                        Disabling push notifications does not
                        remove your order history or outstanding
                        payment obligations.
                    </p>

                </section>


                {/* BROWSER STORAGE */}

                <section>

                    <h2>8. Browser Storage</h2>

                    <p>
                        We use browser local storage to maintain
                        your login session and service workers
                        to support website functionality and
                        push notifications.
                    </p>

                    <p>
                        You may clear your browser storage or
                        sign out to remove the locally stored
                        login session.
                    </p>

                    <p>
                        Clearing browser storage does not delete
                        information stored in our database.
                    </p>

                </section>


                {/* SECURITY */}

                <section>

                    <h2>9. Data Security</h2>

                    <p>
                        We use authentication, authorization,
                        password hashing and encrypted network
                        connections to help protect customer
                        information.
                    </p>

                    <p>
                        Administrative functions are restricted
                        to authorized administrator accounts.
                    </p>

                    <p>
                        However, no electronic storage or
                        transmission method can guarantee
                        absolute security.
                    </p>

                </section>


                {/* DATA RETENTION */}

                <section>

                    <h2>10. Data Retention</h2>

                    <p>
                        Customer information is retained as
                        necessary to provide account services,
                        fulfill orders, manage outstanding
                        payments and maintain required
                        business records.
                    </p>

                    <p>
                        Information that is no longer necessary
                        may be deleted or anonymized, subject
                        to applicable legal and business
                        record-keeping requirements.
                    </p>

                </section>


                {/* CUSTOMER PRIVACY RIGHTS */}

                <section>

                    <h2>11. Your Privacy Rights</h2>

                    <p>
                        Subject to applicable Philippine data
                        privacy laws, customers may request:
                    </p>

                    <ul>
                        <li>Access to their personal information.</li>

                        <li>Correction of inaccurate information.</li>

                        <li>Deletion of eligible personal information.</li>

                        <li>Withdrawal of consent where applicable.</li>

                        <li>Information about how their data is used.</li>
                    </ul>

                    <p>
                        Customers may update their saved delivery
                        information through the website.
                    </p>

                </section>


                {/* ACCOUNT DELETION */}

                <section>

                    <h2>12. Account and Data Deletion</h2>

                    <p>
                        Customers who wish to delete their
                        account or personal information may
                        submit a request by email.
                    </p>

                    <p>
                        Please include the email address
                        associated with your Fresh Meat Shop
                        account so we can verify your identity.
                    </p>

                    <p>
                        Certain order and payment records may
                        need to be retained for legitimate
                        business or legal purposes, including
                        unresolved payment obligations.
                    </p>

                    <a href="mailto:gunohazeljane19@gmail.com?subject=Account%20Deletion%20Request">
                        Request account or data deletion
                    </a>

                </section>


                {/* GOOGLE ACCOUNT ACCESS */}

                <section>

                    <h2>13. Managing Google Account Access</h2>

                    <p>
                        Customers who use Google Sign-In may
                        manage or revoke application access
                        through their Google Account settings.
                    </p>

                    <p>
                        Visit{" "}

                        <a
                            href="https://myaccount.google.com/connections"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Google Account Connections
                        </a>

                        {" "}to manage connected applications.
                    </p>

                    <p>
                        Revoking Google access does not
                        automatically delete existing customer
                        records from Fresh Meat Shop.
                    </p>

                </section>


                {/* APPLICABLE LAW */}

                <section>

                    <h2>14. Applicable Privacy Laws</h2>

                    <p>
                        Fresh Meat Shop aims to handle personal
                        information in accordance with applicable
                        laws of the Republic of the Philippines,
                        including the Data Privacy Act of 2012
                        (Republic Act No. 10173).
                    </p>

                </section>


                {/* POLICY CHANGES */}

                <section>

                    <h2>15. Changes to This Policy</h2>

                    <p>
                        We may update this Privacy Policy when
                        our website, services or data handling
                        practices change.
                    </p>

                    <p>
                        Updated versions will be published
                        on this page with the applicable
                        effective date.
                    </p>

                </section>


                {/* CONTACT INFORMATION */}

                <section>

                    <h2>16. Contact Us</h2>

                    <p>
                        For privacy questions, account concerns
                        or requests concerning your personal
                        information, please contact:
                    </p>

                    <p>
                        <strong>Fresh Meat Shop</strong>
                    </p>

                    <p>
                        Email:{" "}

                        <a href="mailto:gunohazeljane19@gmail.com">
                            gunohazeljane19@gmail.com
                        </a>

                    </p>

                    <p>
                        Website:{" "}

                        <a href="/">
                            Fresh Meat Shop
                        </a>

                    </p>

                    <p>
                        Please also review our{" "}

                        <a href="/terms">
                            Terms of Service
                        </a>

                        .
                    </p>

                </section>

            </main>

            <Footer />

        </>

    );

}