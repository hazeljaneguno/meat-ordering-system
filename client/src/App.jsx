
import React, {
    useState,
    useEffect,
    useCallback,
    useMemo,
    useRef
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


/* ========================================
   SHARED COMPONENTS
======================================== */

import Header from "./components/Header";
import Orders from "./components/Orders";
import Footer from "./components/Footer";


/* ========================================
   LEGAL PAGES
======================================== */

import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";


/* ========================================
   AUTHENTICATION
======================================== */

import Login from "./auth/Login";
import VerifyEmail from "./auth/VerifyEmail";


/* ========================================
   CUSTOMER PAGES
======================================== */

import Shop from "./customer/Shop";
import Cart from "./customer/Cart";
import Notifications from "./customer/Notifications";


/* ========================================
   ADMIN PAGES
======================================== */

import Dashboard from "./admin/Dashboard";
import Products from "./admin/Products";
import Schedules from "./admin/Schedules";
import Riders from "./admin/Riders";


/* ========================================
   DELIVERY RIDER PAGES
======================================== */

import Deliveries from "./rider/Deliveries";

import "./styles/riders.css";


/* ========================================
   DEFAULT ACCOUNT PAGE
======================================== */

function defaultTab(account) {

    switch (account?.role) {

        case "admin":
            return "Dashboard";

        case "rider":
            return "Deliveries";

        default:
            return "Shop";

    }

}


/* ========================================
   DEFAULT SCHEDULE
======================================== */

const initialSchedule = {

    name: "",

    start: "08:00",

    end: "09:00",

    available: true

};


/* ========================================
   APPLICATION
======================================== */

export default function App() {


    /* =====================================
       AUTHENTICATION STATE
    ===================================== */

    const [user, U] = useState(session);

    const [register, R] = useState(false);

    const admin = user?.role === "admin";

    const rider = user?.role === "rider";

    const customer = user?.role === "customer";


    /* =====================================
       NAVIGATION STATE
    ===================================== */

    const [tab, T] = useState(
        () => defaultTab(session)
    );


    /* =====================================
       DATABASE STATE
    ===================================== */

    const [products, P] = useState([]);

    const [schedules, S] = useState([]);

    const [orders, O] = useState([]);

    const [notes, N] = useState([]);


    /* =====================================
       SHOPPING CART
    ===================================== */

    const [cart, C] = useState({});


    /* =====================================
       APPLICATION STATUS
    ===================================== */

    const [error, E] = useState("");

    const [loading, setLoading] = useState(true);

    const accountVersion = useRef(0);


    /* =====================================
       ADMIN PRODUCT FORM
    ===================================== */

    const [edit, D] = useState({
        ...blank
    });


    /* =====================================
       ADMIN DELIVERY FORM
    ===================================== */

    const [sched, H] = useState({
        ...initialSchedule
    });


    /* =====================================
       PUBLIC LEGAL PAGE
    ===================================== */

    const pathname = window.location.pathname

        .replace(/\/+$/, "") || "/";

    const legalPage = [

        "/privacy",

        "/terms"

    ].includes(pathname);


    /* =====================================
       API ERROR HANDLER
    ===================================== */

    const run = useCallback(async action => {

        const version = accountVersion.current;

        E("");

        try {

            return await action();

        } catch (error) {

            if (version === accountVersion.current) {

                E(

                    error.message ||

                    "Something went wrong. Please try again."

                );

            }

            return undefined;

        }

    }, []);


    /* =====================================
       REFRESH APPLICATION DATA
    ===================================== */

    const refresh = useCallback(async (

        isCurrent = () => true

    ) => {

        const version = accountVersion.current;

        const current = () =>

            isCurrent() &&

            version === accountVersion.current;


        /* =================================
           DELIVERY RIDER DATA
        ================================= */

        if (rider) {

            const assignedOrders = await api(
                "/rider/orders"
            );

            if (!current()) return;

            O(

                Array.isArray(assignedOrders)

                    ? assignedOrders

                    : []

            );

            P([]);

            S([]);

            N([]);

            return;

        }


        /* =================================
           ADMIN OR CUSTOMER DATA
        ================================= */

        const productPath = admin

            ? "/admin/products"

            : "/products";

        const schedulePath = admin

            ? "/admin/schedules"

            : "/schedules";


        const requests = [

            api(productPath),

            api(schedulePath)

        ];


        /* LOAD AUTHENTICATED ACCOUNT DATA */

        if (user && (admin || customer)) {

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


        /* IGNORE OUTDATED ACCOUNT REQUESTS */

        if (!current()) return;


        P(

            Array.isArray(productData)

                ? productData

                : []

        );

        S(

            Array.isArray(scheduleData)

                ? scheduleData

                : []

        );

        O(

            Array.isArray(orderData)

                ? orderData

                : []

        );

        N(

            Array.isArray(notificationData)

                ? notificationData

                : []

        );

    }, [user, admin, rider, customer]);


    /* =====================================
       AUTOMATIC DATA REFRESH
    ===================================== */

    useEffect(() => {

        if (legalPage) return;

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


        /* INITIAL DATA LOAD */

        load(true);


        /* REFRESH EVERY TEN SECONDS */

        const timer = setInterval(() => {

            if (

                document.visibilityState === "visible"

            ) {

                load();

            }

        }, 10000);


        /* CLEANUP */

        return () => {

            active = false;

            clearInterval(timer);

        };

    }, [refresh, legalPage]);


    /* =====================================
       UPDATE USER SESSION
    ===================================== */

    const updateUser = useCallback(account => {

        accountVersion.current++;

        setSession(account);

        U(account);


        /* CLEAR PREVIOUS ACCOUNT DATA */

        O([]);

        N([]);

        P([]);

        S([]);

        C({});


        /* RESET ADMIN FORMS */

        D({
            ...blank
        });

        H({
            ...initialSchedule
        });


        /* RESET AUTHENTICATION FORM */

        R(false);


        /* RESET APPLICATION STATUS */

        E("");

        setLoading(true);


        /* OPEN CORRECT ACCOUNT DASHBOARD */

        T(
            defaultTab(account)
        );

    }, []);


    /* =====================================
       HANDLE EXPIRED SESSION
    ===================================== */

    useEffect(() => {

        function handleExpiredSession() {

            updateUser(null);

            T("Login");

            E(

                "Your session has expired. Please sign in again."

            );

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

    }, [updateUser]);


    /* =====================================
       SHOPPING CART ITEMS
    ===================================== */

    const entries = useMemo(() => {

        if (admin || rider) {

            return [];

        }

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

    }, [cart, products, admin, rider]);


    /* =====================================
       TOTAL ORDER AMOUNT
    ===================================== */

    const total = useMemo(() => {

        return entries.reduce(

            (sum, item) =>

                sum +

                Number(item.p.price) *

                item.quantity,

            0

        );

    }, [entries]);


    /* =====================================
       ENABLE PHONE NOTIFICATIONS
    ===================================== */

    function enable() {

        return run(async () => {

            await enablePush(E);

        });

    }


    /* =====================================
       SHARED PAGE PROPERTIES
    ===================================== */

    const pageProps = {


        /* AUTHENTICATION */

        user,

        U: updateUser,

        admin,

        rider,

        customer,

        register,

        R,


        /* NAVIGATION */

        tab,

        T,


        /* PRODUCTS */

        products,

        P,

        edit,

        D,


        /* DELIVERY SCHEDULES */

        schedules,

        S,

        sched,

        H,


        /* ORDERS */

        orders,

        O,


        /* NOTIFICATIONS */

        notes,

        N,

        enable,


        /* SHOPPING CART */

        cart,

        C,

        entries,

        total,


        /* APPLICATION STATUS */

        error,

        E,

        loading,


        /* API FUNCTIONS */

        run,

        refresh

    };


    /* =====================================
       PUBLIC LEGAL PAGES
    ===================================== */

    if (pathname === "/privacy") {

        return <Privacy />;

    }

    if (pathname === "/terms") {

        return <Terms />;

    }


    /* =====================================
       APPLICATION INTERFACE
    ===================================== */

    return (

        <>


            {/* APPLICATION HEADER */}

            <Header {...pageProps} />


            <main className="app-main">
                {customer && <VerifyEmail key={user.id} user={user} onVerified={account => { setSession(account); U(account); }} />}


                {/* STATUS MESSAGE */}

                {error && (

                    <aside

                        className="app-message"

                        role="status"

                    >

                        <span>

                            {error}

                        </span>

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


                {/* LOADING STATE */}

                {loading && tab !== "Login" && (

                    <div

                        className="app-loading"

                        role="status"

                    >

                        <div className="loading-spinner" />

                        <span>

                            Loading...

                        </span>

                    </div>

                )}


                {/* =================================
                   AUTHENTICATION PAGE
                ================================= */}

                {tab === "Login" && (

                    <Login {...pageProps} />

                )}


                {/* =================================
                   CUSTOMER AND GUEST PAGES
                ================================= */}

                {!admin && !rider && (

                    <>

                        <Shop {...pageProps} />

                        <Cart {...pageProps} />

                    </>

                )}


                {/* =================================
                   ADMIN DASHBOARD
                ================================= */}

                {admin && (

                    <>

                        <Dashboard {...pageProps} />

                        <Products {...pageProps} />

                        <Schedules {...pageProps} />


                        {/* RIDER ACCOUNT MANAGEMENT */}

                        {tab === "Riders" && (

                            <Riders />

                        )}

                    </>

                )}


                {/* =================================
                   DELIVERY RIDER DASHBOARD
                ================================= */}

                {rider &&

                    ["Deliveries", "Map"].includes(tab) && (

                    <Deliveries

                        key={user.id}

                        {...pageProps}

                    />

                )}


                {/* =================================
                   CUSTOMER AND ADMIN ORDERS
                ================================= */}

                {user && !rider && (

                    <>

                        <Orders {...pageProps} />

                        <Notifications {...pageProps} />

                    </>

                )}

            </main>


            {/* APPLICATION FOOTER */}

            <Footer />

        </>

    );

}
