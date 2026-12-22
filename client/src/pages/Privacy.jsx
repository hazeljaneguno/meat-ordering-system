import React from "react";

import Footer from "../components/Footer";

import "../styles/legal.css";

export default function Privacy() {

    return (

        <>

            <main className="legal-page">

                <a href="/" className="legal-back">
                    ← Back to Fresh Meat Shop
                </a>

                <header className="legal-heading">

                    <span>Fresh Meat Shop</span>

                    <h1>Privacy Policy</h1>

                    <p>Effective date: December 22, 2026</p>

                </header>

                <section>

                    <h2>1. Introduction</h2>

                    <p>
                        Fresh Meat Shop respects your privacy.
                        This policy explains how we collect,
                        use, store and protect your personal
                        information when you use our online
                        meat ordering website.
                    </p>

                </section>

                <section>

                    <h2>2. Information We Collect</h2>

                    <ul>
                        <li>Full name and email address.</li>
                        <li>Google account identifier and profile picture.</li>
                        <li>Contact number and delivery address.</li>
                        <li>Selected delivery location.</li>
                        <li>Order history and purchased products.</li>
                        <li>Payment records and outstanding balances.</li>
                        <li>Push notification subscription information.</li>
                    </ul>

                </section>

                <section>

                    <h2>3. Google Sign-In</h2>

                    <p>
                        Customers may sign in using their
                        existing Google accounts.
                    </p>

                    <p>
                        We use your Google account identifier,
                        name, email address and profile picture
                        to authenticate your identity and
                        manage your customer account.
                    </p>

                    <p>
                        We do not request access to your Gmail
                        messages, Google Drive files, contacts
                        or Google account password.
                    </p>

                    <p>
                        Google account information is used
                        to provide authentication and
                        customer account functionality.
                    </p>

                </section>

                <section>

                    <h2>4. How We Use Your Information</h2>

                    <ul>
                        <li>Create and manage customer accounts.</li>
                        <li>Process and fulfill customer orders.</li>
                        <li>Save delivery information for future orders.</li>
                        <li>Coordinate Sunday deliveries.</li>
                        <li>Track received and outstanding payments.</li>
                        <li>Send delivery updates and payment reminders.</li>
                        <li>Maintain website security and functionality.</li>
                    </ul>

                </section>

                <section>

                    <h2>5. Payment Information</h2>

                    <p>
                        Fresh Meat Shop records cash payments,
                        approved deferred payments, partial
                        payments and outstanding balances.
                    </p>

                    <p>
                        Our current system does not collect
                        credit card or online banking credentials.
                    </p>

                </section>

                <section>

                    <h2>6. Data Storage and Service Providers</h2>

                    <p>
                        Our website uses third-party services
                        to provide its functionality, including
                        Google for authentication, MongoDB for
                        database storage, Render for backend
                        hosting and Vercel for frontend hosting.
                    </p>

                    <p>
                        Customer information may be processed
                        by these services as necessary to
                        operate the website.
                    </p>

                </section>

                <section>

                    <h2>7. Notifications</h2>

                    <p>
                        With your permission, we may send
                        browser notifications about orders,
                        delivery progress, payment deadlines
                        and outstanding balances.
                    </p>

                    <p>
                        You may disable push notifications
                        through your browser or device settings.
                    </p>

                </section>

                <section>

                    <h2>8. Browser Storage</h2>

                    <p>
                        We use browser local storage to maintain
                        your login session and service workers
                        to support website functionality and
                        push notifications.
                    </p>

                </section>

                <section>

                    <h2>9. Data Security</h2>

                    <p>
                        We use authentication, access controls,
                        password hashing and encrypted network
                        connections to help protect customer
                        information.
                    </p>

                    <p>
                        No electronic storage or transmission
                        method can guarantee absolute security.
                    </p>

                </section>

                <section>

                    <h2>10. Data Retention and Deletion</h2>

                    <p>
                        Customer information may be retained
                        as necessary to fulfill orders, manage
                        outstanding payments, maintain business
                        records and comply with applicable laws.
                    </p>

                    <p>
                        You may contact us to request access,
                        correction or deletion of your personal
                        information, subject to applicable
                        legal and record-keeping requirements.
                    </p>

                </section>

                <section>

                    <h2>11. Changes to This Policy</h2>

                    <p>
                        We may update this Privacy Policy
                        when our website or data handling
                        practices change.
                    </p>

                    <p>
                        Updated versions will be published
                        on this page.
                    </p>

                </section>

                <section>

                    <h2>12. Contact Us</h2>

                    <p>
                        For privacy questions or requests
                        concerning your personal information,
                        please contact Fresh Meat Shop.
                    </p>

                    <a href="mailto:gunohazeljan e19@gmail.com".replace>
                    </a>

                    <a href="mailto:gunohazel jane19@gmail.com">
                        Contact Fresh Meat Shop
                    </a>

                </section>

            </main>

            <Footer />

        </>

    );

}