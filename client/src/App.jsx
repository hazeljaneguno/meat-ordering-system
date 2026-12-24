import React, {
    useState,
    useEffect,
    useCallback,
    useMemo
} from "react";


/* ========================================
   SERVICES
======================================== */

import {
    api,
    session,
    setSession
} from "./services/api";

import {
    enable as enablePush
} from "./services/push";

import { blank } from "./utils/constants";
import Footer from "./components/Footer";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";

/* ========================================
   SHARED COMPONENTS
======================================== */

import Header from "./components/Header";
import Orders from "./components/Orders";


/* ========================================
   AUTHENTICATION
======================================== */

import Login from "./auth/Login";


/* ========================================
   CUSTOMER PAGES
======================================== */

import Shop from "./customer/Shop";
import Cart from "./customer/Cart";
import Notifications from "./customer/Notifications";


/* ========================================
   ADMIN PAGES
======================================== */

import Riders from "./admin/Riders";
import Deliveries from "./rider/Deliveries";
import "./styles/riders.css";
import Dashboard from "./admin/Dashboard";
import Products from "./admin/Products";
import Schedules from "./admin/Schedules";


/* ========================================
   APPLICATION
======================================== */

export default function App() {

    /* ====================================
       AUTHENTICATION STATE
    ==================================== */

    const [user, U] = useState(session);

    const [register, R] = useState(false);

    const admin = user?.role === "admin";
    const rider = user?.role === "rider";


    /* ====================================
       NAVIGATION STATE
    ==================================== */

    const [tab, T] = useState(
        session?.role === "rider" ? "Deliveries" : session?.role === "admin"
            ? "Dashboard"
            : "Shop"
    );


    /* ====================================
       DATABASE STATE
    ==================================== */

    const [products, P] = useState([]);

    const [schedules, S] = useState([]);

    const [orders, O] = useState([]);

    const [notes, N] = useState([]);


    /* ====================================
       SHOPPING CART
    ==================================== */

    const [cart, C] = useState({});


    /* ====================================
       APPLICATION STATUS
    ==================================== */

    const [error, E] = useState("");

    const [loading, setLoading] = useState(true);


    /* ====================================
       ADMIN PRODUCT FORM
    ==================================== */

    const [edit, D] = useState({
        ...blank
    });


    /* ====================================
       ADMIN DELIVERY FORM
    ==================================== */

    const [sched, H] = useState({

        name: "",

        start: "08:00",

        end: "09:00",

        available: true

    });


    /* ====================================
       API ERROR HANDLER
    ==================================== */

    const run = useCallback(async (action) => {

        E("");

        try {

            return await action();

        } catch (error) {

            E(
                error.message ||
                "Something went wrong. Please try again."
            );

            return undefined;

        }

    }, []);


    /* ====================================
       REFRESH APPLICATION DATA
    ==================================== */

    const refresh = useCallback(async (
        isCurrent = () => true
    ) => {

        if (rider) { const data = await api("/rider/orders"); if(isCurrent()) { O(data); P([]); S([]); N([]); } return; }
        const productPath = admin
            ? "/admin/products"
            : "/products";

        const schedulePath = admin
            ? "/admin/schedules"
            : "/schedules";


        // Load products and delivery schedules

        const requests = [

            api(productPath),

            api(schedulePath)

        ];


        // Load private account data

        if (user) {

            requests.push(

                api(
                    admin
                        ? "/admin/orders"
                        : "/orders"
                ),

                api("/notifications")

            );

        }


        const [
            productData,
            scheduleData,
            orderData,
            notificationData
        ] = await Promise.all(requests);


        // Ignore outdated requests

        if (!isCurrent()) return;


        P(productData || []);

        S(scheduleData || []);

        O(orderData || []);

        N(notificationData || []);

    }, [user, admin, rider]);


    /* ====================================
       AUTOMATIC DATA REFRESH
    ==================================== */

    useEffect(() => {

        let active = true;

        let refreshing = false;


        async function load(initial = false) {

            if (!active || refreshing) return;

            refreshing = true;

            if (initial) {
                setLoading(true);
            }

            try {

                await refresh(() => active);

            } catch (error) {

                if (active && initial) {

                    E(
                        error.message ||
                        "Unable to load application data."
                    );

                }

            } finally {

                refreshing = false;

                if (active) {
                    setLoading(false);
                }

            }

        }


        // Load immediately

        load(true);


        // Refresh every 10 seconds

        const timer = setInterval(() => {

            if (document.visibilityState === "visible") {
                load();
            }

        }, 10000);


        // Clean up when account changes

        return () => {

            active = false;

            clearInterval(timer);

        };

    }, [refresh]);


    /* ====================================
       ACCOUNT NAVIGATION
    ==================================== */

    useEffect(() => {

        T(
            rider ? "Deliveries" : admin
                ? "Dashboard"
                : "Shop"
        );

    }, [user, admin, rider]);

    /* =========================================
   HANDLE EXPIRED LOGIN SESSION
========================================= */

useEffect(() => {

    function handleExpiredSession() {

        U(null);

        E("Your session has expired. Please sign in again.");

    }

    window.addEventListener(
        "meat-session-expired",
        handleExpiredSession
    );

    return () => {

        window.removeEventListener(
            "meat-session-expired",
            handleExpiredSession
        );

    };

}, []);

    /* ====================================
       UPDATE USER SESSION
    ==================================== */

    function updateUser(account) {

        setSession(account);

        U(account);

        // Clear previous account information

        O([]);

        N([]);

        P([]);

        S([]);

        if (!account || account.role === "admin") {
            C({});
        }

        E("");

    }


    /* ====================================
       SHOPPING CART ITEMS
    ==================================== */

    const entries = useMemo(() => {

        return Object.entries(cart)

            .map(([id, quantity]) => ({

                p: products.find(
                    product => product._id === id
                ),

                quantity: Number(quantity)

            }))

            .filter(item =>

                item.p &&

                item.p.available !== false &&

                Number.isFinite(item.quantity) &&

                item.quantity > 0

            );

    }, [cart, products]);


    /* ====================================
       TOTAL ORDER AMOUNT
    ==================================== */

    const total = useMemo(() => {

        return entries.reduce(

            (sum, item) =>

                sum +
                Number(item.p.price) *
                item.quantity,

            0

        );

    }, [entries]);


    /* ====================================
       ENABLE PHONE NOTIFICATIONS
    ==================================== */

    function enable() {

        return run(async () => {

            await enablePush(E);

        });

    }


    /* ====================================
       SHARED PAGE PROPERTIES
    ==================================== */

    const pageProps = {

        // Authentication

        user,

        U: updateUser,

        admin,

        register,

        R,


        // Navigation

        tab,

        T,


        // Products

        products,

        P,

        edit,

        D,


        // Delivery schedules

        schedules,

        S,

        sched,

        H,


        // Orders

        orders,

        O,


        // Notifications

        notes,

        N,

        enable,


        // Shopping cart

        cart,

        C,

        entries,

        total,


        // Application status

        error,

        E,

        loading,


        // API functions

        run,

        refresh

    };
/* ========================================
   PUBLIC LEGAL PAGES
======================================== */

const pathname = window.location.pathname
    .replace(/\/+$/, "") || "/";

if (pathname === "/privacy") {

    return <Privacy />;

}

if (pathname === "/terms") {

    return <Terms />;

}
    /* ====================================
       APPLICATION INTERFACE
    ==================================== */

    return (

        <>

            <Header {...pageProps} />

            <main className="app-main">

                {/* STATUS MESSAGE */}

                {error && (

                    <aside
                        className="app-message"
                        role="status"
                    >

                        <span>{error}</span>

                        <button
                            type="button"
                            className="message-close"
                            aria-label="Close message"
                            onClick={() => E("")}
                        >
                            ×
                        </button>

                    </aside>

                )}


                {/* LOADING */}

                {loading && tab !== "Login" && (

                    <div
                        className="app-loading"
                        role="status"
                    >

                        <div className="loading-spinner" />

                        <span>Loading...</span>

                    </div>

                )}


                {/* AUTHENTICATION */}

                <Login {...pageProps} />


                {/* CUSTOMER PAGES */}

                {!admin && !rider && (

                    <>

                        <Shop {...pageProps} />

                        <Cart {...pageProps} />

                    </>

                )}


                {/* ADMIN PAGES */}

                {admin && (

                    <>

                        <Dashboard {...pageProps} />
                        {tab === "Riders" && <Riders />}

                        <Products {...pageProps} />

                        <Schedules {...pageProps} />

                    </>

                )}


                {/* AUTHENTICATED PAGES */}

                {rider && <Deliveries key={user.id} {...pageProps} />}
                {user && !rider && (

                    <>

                        <Orders {...pageProps} />

                        <Notifications {...pageProps} />

                    </>

                )}

            </main>
            
            <Footer />
        </>

    );

}