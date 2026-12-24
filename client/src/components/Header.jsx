import React, { useState } from "react";

import {
    api,
    setSession
} from "../services/api";

import "../styles/navigation.css";


/* ========================================
   NAVIGATION ITEMS
======================================== */

const adminNavigation = [
    "Dashboard",
    "Products",
    "Removed",
    "Orders",
    "Schedules", "Riders"
];

const customerNavigation = [
    "Shop",
    "Cart",
    "My orders",
    "Notifications"
];


/* ========================================
   HEADER COMPONENT
======================================== */

export default function Header({

    user,
    U,
    tab,
    T,
    O,
    notes = [],
    N,
    C,
    admin,
    run,
    entries = []

}) {

    const [signingOut, setSigningOut] = useState(false);


    /* ========================================
       NAVIGATION
    ======================================== */

    const rider = user?.role === "rider";
    const navigation = rider ? ["Deliveries", "Map"] : admin
        ? adminNavigation
        : customerNavigation;


    /* ========================================
       NOTIFICATION COUNT
    ======================================== */

    const unreadCount = notes.filter(
        notification => !notification.read
    ).length;


    /* ========================================
       CART COUNT
    ======================================== */

    const cartCount = entries.length;


    /* ========================================
       SIGN OUT
    ======================================== */

    async function handleSignOut() {

        if (signingOut) return;

        setSigningOut(true);

        try {

            // Remove the customer's push subscription

            if ("serviceWorker" in navigator) {

                const registration =
                    await navigator.serviceWorker
                        .getRegistration();

                const subscription =
                    await registration?.pushManager
                        ?.getSubscription();

                if (subscription) {

                    try {

                        await api(
                            "/push/unsubscribe",
                            "POST",
                            {
                                endpoint: subscription.endpoint
                            }
                        );

                    } finally {

                        await subscription.unsubscribe();

                    }

                }

            }

        } catch (error) {

            console.warn(
                "Push unsubscribe failed:",
                error.message
            );

        } finally {

            // Clear account session

            setSession(null);

            U(null);

            // Clear private account information

            C({});
            O([]);
            N([]);

            // Return to customer shop

            T("Shop");

            setSigningOut(false);

        }

    }


    /* ========================================
       HANDLE NAVIGATION
    ======================================== */

    function handleNavigation(page) {

        const privatePages = [
            "My orders",
            "Notifications"
        ];

        if (!user && privatePages.includes(page)) {

            T("Login");

            return;

        }

        T(page);

    }


    /* ========================================
       HEADER INTERFACE
    ======================================== */

    return (

        <div className="site-header">

            <header className="shop-header">

                {/* SHOP BRAND */}

                <button
                    type="button"
                    className="shop-brand"
                    onClick={() =>
                        T(rider ? "Deliveries" : admin ? "Dashboard" : "Shop")
                    }
                >

                    <img
    src="/logo.png"
    alt="Fresh Meat Shop"
    className="shop-brand-logo"
/>

                    <div className="brand-information">

                        <strong>
                            Fresh Meat Shop
                        </strong>

                        <span>
                            Every Sunday delivery
                        </span>

                    </div>

                </button>


                {/* ACCOUNT INFORMATION */}

                <div className="header-account">

                    {user ? (

                        <>

                            <div className="account-avatar">

                                {user.name
                                    ?.charAt(0)
                                    .toUpperCase() || "U"}

                            </div>

                            <div className="account-information">

                                <strong>
                                    {user.name || "Account"}
                                </strong>

                                <small>
                                    {admin
                                        ? "Administrator"
                                        : rider ? "Delivery rider" : "Customer"}
                                </small>

                            </div>

                            <button
                                type="button"
                                className="sign-out-button"
                                disabled={signingOut}
                                onClick={handleSignOut}
                            >

                                {signingOut
                                    ? "Signing out..."
                                    : "Sign out"}

                            </button>

                        </>

                    ) : (

                        <button
                            type="button"
                            className="sign-in-button"
                            onClick={() => T("Login")}
                        >
                            Sign in
                        </button>

                    )}

                </div>

            </header>


            {/* MAIN NAVIGATION */}

            <nav
                className="shop-navigation"
                aria-label="Main navigation"
            >

                <div className="navigation-inner">

                    {navigation.map(page => (

                        <button
                            type="button"
                            key={page}
                            className={
                                `navigation-button ${
                                    tab === page
                                        ? "selected"
                                        : ""
                                }`
                            }
                            aria-current={
                                tab === page
                                    ? "page"
                                    : undefined
                            }
                            onClick={() =>
                                handleNavigation(page)
                            }
                        >

                            <span>{rider && page === "Map" ? "My Destinations" : page}</span>


                            {/* CART COUNT */}

                            {page === "Cart" &&
                                cartCount > 0 && (

                                    <span className="navigation-count">

                                        {cartCount}

                                    </span>

                                )}


                            {/* UNREAD NOTIFICATIONS */}

                            {page === "Notifications" &&
                                unreadCount > 0 && (

                                    <span className="navigation-count">

                                        {unreadCount > 99
                                            ? "99+"
                                            : unreadCount}

                                    </span>

                                )}

                        </button>

                    ))}

                </div>

            </nav>

        </div>

    );

}