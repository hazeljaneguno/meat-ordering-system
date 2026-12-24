
import React, {
    useState,
    useEffect,
    useRef
} from "react";

import { api } from "../services/api";

import {
    money,
    stages
} from "../utils/constants";

import Tracking, {
    valid,
    activeStatus
} from "../delivery/Tracking";

import DeliveryProof, { ProofEditor, emptyProof, proofReady } from "../delivery/DeliveryProof";
import Map from "../delivery/Map";

import "../styles/deliveries.css";


/* ========================================
   DELIVERY CONFIGURATION
======================================== */

const closedStatuses = [
    "Delivered",
    "Cancelled",
    "Canceled"
];

const riderStatuses = [
    "Out for delivery",
    "On the way to your house",
    "Arrived",
    "Delivered"
];

function balance(order) {

    return Math.max(
        0,
        Number(order.total || 0) -
        Number(order.amountPaid || 0)
    );

}

function isClosed(order) {

    return closedStatuses.includes(order.status);

}

function orderNumber(order) {

    return String(order._id)
        .slice(-8)
        .toUpperCase();

}


/* ========================================
   DELIVERY RIDER DASHBOARD
======================================== */

export default function Deliveries({

    orders = [],
    refresh,
    tab

}) {

    /* =====================================
       DELIVERY STATES
    ===================================== */

    const [destination, setDestination] =
        useState("");

    const [autoGPS, setAutoGPS] = useState(false);

    const [trackingId, setTrackingId] =
        useState(null);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");

    const [busy, setBusy] =
        useState(false);

    const [search, setSearch] =
        useState("");

    const [area, setArea] =
        useState("All");

    const [filter, setFilter] =
        useState("Active");

    const submitting = useRef(false);


    /* =====================================
       DELIVERY STATISTICS
    ===================================== */

    const openOrders = orders.filter(
        order => !isClosed(order)
    );

    const deliveredOrders = orders.filter(
        order => order.status === "Delivered"
    );

    const activeOrders = orders.filter(
        order => activeStatus(order.status)
    );

    const pendingOrders = openOrders.filter(
        order => !activeStatus(order.status)
    );


    /* =====================================
       DELIVERY AREAS
    ===================================== */

    const areas = [

        "All",

        ...new Set(

            openOrders
                .map(order => order.location)
                .filter(Boolean)

        )

    ];


    /* =====================================
       CURRENT DESTINATION
    ===================================== */

    const mapOrder = openOrders.find(

        order => order._id === destination

    );

    const trackingOrder = orders.find(

        order => order._id === trackingId

    );


    /* =====================================
       SYNCHRONIZE SELECTED DESTINATION
    ===================================== */

    useEffect(() => {

        if (
            destination &&
            !openOrders.some(
                order => order._id === destination
            )
        ) {

            setDestination("");

        }

    }, [orders, destination]);


    /* =====================================
       SEARCH DELIVERIES
    ===================================== */

    const keyword = search
        .trim()
        .toLowerCase();

    function matchesSearch(order) {

        return [

            order.name,
            order.location,
            order.address,
            order._id

        ].some(value =>

            String(value || "")
                .toLowerCase()
                .includes(keyword)

        );

    }


    const destinations = openOrders.filter(

        order =>

            (
                area === "All" ||
                order.location === area
            ) &&

            matchesSearch(order)

    );


    const visibleOrders = orders.filter(

        order => {

            const matchesFilter =

                filter === "All" ||

                (
                    filter === "Active" &&
                    !isClosed(order)
                ) ||

                (
                    filter === "Delivered" &&
                    order.status === "Delivered"
                );

            return (
                matchesFilter &&
                matchesSearch(order)
            );

        }

    );


    /* =====================================
       API ACTION HANDLER
    ===================================== */

    async function act(action, message) {

        if (submitting.current) return false;

        submitting.current = true;

        setBusy(true);

        setError("");

        setSuccess("");

        try {

            await action();

            if (message) {

                setSuccess(message);

            }

            try {

                await refresh?.();

            } catch {

                setError(
                    "Changes saved, but the delivery list could not be refreshed."
                );

            }

            return true;

        } catch (error) {

            setError(

                error.message ||
                "Unable to update delivery."

            );

            return false;

        } finally {

            submitting.current = false;

            setBusy(false);

        }

    }


    /* =====================================
       ACCEPT DELIVERY
    ===================================== */

    function acceptDelivery(order) {

        return act(

            () => api(

                `/rider/orders/${order._id}/accept`,

                "PATCH",

                {}

            ),

            "Delivery accepted successfully."

        );

    }


    /* =====================================
       SELECT DESTINATION
    ===================================== */

    function selectDestination(order) {

        if (busy || trackingId) return;

        setDestination(order._id);

        setError("");

        setSuccess("");

    }


    /* =====================================
       OPEN LIVE GPS TRACKING
    ===================================== */

    function openTracking(order) {

        if (!order.acceptedAt) {

            setError(
                "Accept this delivery before starting GPS tracking."
            );

            return;

        }

        if (!activeStatus(order.status)) {

            setError(
                "Start the delivery before opening live GPS tracking."
            );

            return;

        }

        setAutoGPS(false);
        setTrackingId(order._id);

    }


    /* =====================================
       UPDATE DELIVERY STATUS
    ===================================== */

    async function updateStatus(
        order,
        minutes,
        payment, proof
    ) {

        const index = stages.indexOf(
            order.status
        );

        const next = stages[index + 1];

        if (
            !order.acceptedAt ||
            index < 0 ||
            !riderStatuses.includes(next)
        ) return;


        /* VALIDATE DELIVERY TIME */

        if (next === "Out for delivery") {

            const value = Number(minutes);

            if (
                !Number.isInteger(value) ||
                value < 1 ||
                value > 360
            ) {

                setError(
                    "Enter estimated delivery minutes between 1 and 360."
                );

                return;

            }

        }


        /* CONFIRM DELIVERY PAYMENT */

        if (next === "Delivered") {

            if (!proofReady(proof)) { setError("Take a delivery photo and enter the receiver name."); return; }
            if (!payment) {

                setError(
                    "Select the actual payment received."
                );

                return;

            }

            if (!window.confirm(
                "Confirm delivery and payment status?"
            )) return;

        }


        /* CONFIRM OTHER STATUS CHANGES */

        else if (!window.confirm(
            `Update this order to "${next}"?`
        )) {

            return;

        }


        /* SAVE DELIVERY STATUS */

        const saved = await act(

            () => api(

                `/admin/orders/${order._id}/status`,

                "PATCH",

                {

                    status: next,

                    ...(next === "Out for delivery"

                        ? {
                            estimatedDeliveryMinutes:
                                Number(minutes)
                        }

                        : {}),

                    ...(next === "Delivered"

                        ? {
                            paymentConfirmation: payment, deliveryProof: proof
                        }

                        : {})

                }

            ),

            `Delivery updated to ${next}.`

        );


        if (saved && next === "Out for delivery") {
            setDestination(order._id);
            setAutoGPS(true);
            setTrackingId(order._id);
        }

        /* CLEAR COMPLETED DESTINATION */

        if (
            saved &&
            next === "Delivered" &&
            destination === order._id
        ) {

            setDestination("");

        }

    }


    /* =====================================
       CLOSE GPS TRACKING
    ===================================== */

    async function closeTracking() {

        setAutoGPS(false);
        setTrackingId(null);

        try {

            await refresh?.();

        } catch (error) {

            setError(error.message);

        }

    }


    /* =====================================
       CHECK ACTIVE PAGE
    ===================================== */

    if (
        !["Deliveries", "Map"].includes(tab)
    ) {

        return null;

    }


    /* =====================================
       APPLICATION INTERFACE
    ===================================== */

    return (

        <section className="rider-page destinations-page">


            {/* PAGE HEADER */}

            <header className="destinations-heading">

                <div>

                    <h2>

                        {tab === "Map"

                            ? "My Destinations"

                            : "My Deliveries"}

                    </h2>

                    <p>

                        {tab === "Map"

                            ? "Select your next delivery destination."

                            : "Manage your assigned customer deliveries."}

                    </p>

                </div>

                <div className="destinations-icon">

                    🛵

                </div>

            </header>


            {/* DELIVERY STATISTICS */}

            <div className="destinations-stats">

                <article>

                    <small>Assigned</small>

                    <strong>{orders.length}</strong>

                </article>

                <article>

                    <small>Pending</small>

                    <strong>{pendingOrders.length}</strong>

                </article>

                <article>

                    <small>On the way</small>

                    <strong>{activeOrders.length}</strong>

                </article>

                <article>

                    <small>Delivered</small>

                    <strong>{deliveredOrders.length}</strong>

                </article>

            </div>


            {/* ERROR MESSAGE */}

            {error && (

                <div
                    className="rider-error"
                    role="alert"
                >

                    {error}

                </div>

            )}


            {/* SUCCESS MESSAGE */}

            {success && (

                <div
                    className="rider-success"
                    role="status"
                >

                    {success}

                </div>

            )}


            {/* =================================
               MY DESTINATIONS PAGE
            ================================= */}

            {tab === "Map" && (

                <div className="destinations-layout">


                    {/* =========================
                       DESTINATION SELECTOR
                    ========================= */}

                    <aside className="destinations-sidebar">

                        <div className="destinations-list-heading">

                            <h3>Select delivery</h3>

                            <span>

                                {destinations.length} available

                            </span>

                        </div>


                        {/* SEARCH DESTINATION */}

                        <input

                            type="search"

                            className="destination-search"

                            aria-label="Search destinations"
                            placeholder="Search customer or location..."

                            value={search}

                            onChange={event =>

                                setSearch(event.target.value)

                            }

                        />


                        {/* FILTER DELIVERY AREA */}

                        <select

                            className="destination-area"

                            aria-label="Delivery area"

                            value={area}

                            onChange={event =>

                                setArea(event.target.value)

                            }

                        >

                            {areas.map(item => (

                                <option
                                    key={item}
                                    value={item}
                                >

                                    {item === "All"

                                        ? "All delivery areas"

                                        : item}

                                </option>

                            ))}

                        </select>


                        {/* DELIVERY DESTINATION LIST */}

                        <div className="destination-list">

                            {destinations.map(order => (

                                <button

                                    key={order._id}

                                    type="button"

                                    disabled={busy}
                                    aria-pressed={destination === order._id}

                                    className={`destination-option ${
                                        destination === order._id

                                            ? "selected"

                                            : ""
                                    }`}

                                    onClick={() =>

                                        selectDestination(order)

                                    }

                                >

                                    <div className="destination-option-top">

                                        <span className="destination-pin">

                                            📍

                                        </span>

                                        <div className="destination-name">

                                            <strong>

                                                {order.name}

                                            </strong>

                                            <small>

                                                {order.location}

                                            </small>

                                        </div>

                                        <span className="destination-radio">

                                            {destination === order._id

                                                ? "✓"

                                                : ""}

                                        </span>

                                    </div>


                                    <div className="destination-order-id">

                                        Order #{orderNumber(order)}

                                    </div>


                                    <div className="destination-window">

                                        {order.date} · {order.window}

                                    </div>


                                    <div className="destination-option-bottom">

                                        <span className="destination-status">

                                            {order.status}

                                        </span>

                                        <strong>

                                            {money(balance(order))}

                                        </strong>

                                    </div>

                                    {!valid(order.deliveryLocation) && (

                                        <small className="destination-no-pin">

                                            No location pin

                                        </small>

                                    )}

                                </button>

                            ))}


                            {!destinations.length && (

                                <div className="destination-empty">

                                    <span>📦</span>

                                    <strong>

                                        No available destinations

                                    </strong>

                                    <small>

                                        Assigned deliveries will appear here.

                                    </small>

                                </div>

                            )}

                        </div>

                    </aside>


                    {/* =========================
                       SELECTED DESTINATION
                    ========================= */}

                    <main className="destination-main">

                        {mapOrder ? (

                            <>


                                {/* MAP CARD */}

                                <section className="destination-map-card">

                                    <div className="destination-map-heading">

                                        <div>

                                            <small>

                                                Selected destination

                                            </small>

                                            <h3>

                                                {mapOrder.name}

                                            </h3>

                                            <p>

                                                {mapOrder.location}

                                            </p>

                                        </div>

                                        <span className="destination-status">

                                            {mapOrder.status}

                                        </span>

                                    </div>


                                    {/* CUSTOMER LOCATION MAP */}

                                    {valid(mapOrder.deliveryLocation) ? (

                                        <div className="destination-map">

                                            <Map

                                                key={mapOrder._id}

                                                location={
                                                    mapOrder.deliveryLocation
                                                }

                                                rider={

                                                    mapOrder.trackingActive &&

                                                    activeStatus(mapOrder.status) &&

                                                    Date.now() -
                                                    new Date(
                                                        mapOrder.riderLocation?.updatedAt
                                                    ).getTime() < 30000

                                                        ? mapOrder.riderLocation

                                                        : null

                                                }

                                            />

                                            <span className="destination-map-label">

                                                📍 Customer destination

                                            </span>

                                        </div>

                                    ) : (

                                        <div className="destination-missing-map">

                                            <span>📍</span>

                                            <h3>No location pin saved</h3>

                                            <p>

                                                Contact the shop or customer
                                                to confirm the delivery location.

                                            </p>

                                        </div>

                                    )}


                                    {/* DELIVERY ADDRESS */}

                                    <div className="destination-address">

                                        <small>Delivery address</small>

                                        <strong>

                                            {mapOrder.address ||
                                                "Address unavailable"}

                                        </strong>

                                    </div>


                                    {/* NAVIGATION BUTTONS */}

                                    <div className="destination-navigation">

                                        {valid(mapOrder.deliveryLocation) && (

                                            <a

                                                className="destination-primary"

                                                href={`https://www.google.com/maps/dir/?api=1&destination=${mapOrder.deliveryLocation.latitude},${mapOrder.deliveryLocation.longitude}`}

                                                target="_blank"

                                                rel="noopener noreferrer"

                                            >

                                                ➤ Get directions

                                            </a>

                                        )}

                                        {mapOrder.phone && (

                                            <a

                                                className="destination-secondary"

                                                href={`tel:${mapOrder.phone}`}

                                            >

                                                Call customer

                                            </a>

                                        )}

                                    </div>

                                </section>


                                {/* SELECTED ORDER INFORMATION */}

                                <DeliveryCard

                                    key={mapOrder._id}

                                    order={mapOrder}

                                    busy={busy}

                                    acceptDelivery={acceptDelivery}

                                    updateStatus={updateStatus}

                                    openTracking={openTracking}

                                    compact

                                />

                            </>

                        ) : (

                            <div className="destination-placeholder">

                                <div className="destination-placeholder-icon">

                                    📍

                                </div>

                                <h3>Select a delivery destination</h3>

                                <p>

                                    Choose a customer from your assigned
                                    deliveries to view their location,
                                    payment and delivery controls.

                                </p>

                            </div>

                        )}

                    </main>

                </div>

            )}


            {/* =================================
               MY DELIVERIES PAGE
            ================================= */}

            {tab === "Deliveries" && (

                <>


                    {/* DELIVERY FILTERS */}

                    <div className="deliveries-toolbar">

                        <input

                            type="search"

                            placeholder="Search deliveries..."

                            value={search}

                            onChange={event =>

                                setSearch(event.target.value)

                            }

                        />

                        <div className="deliveries-filters">

                            {[
                                "Active",
                                "Delivered",
                                "All"
                            ].map(item => (

                                <button

                                    key={item}

                                    type="button"

                                    className={
                                        filter === item
                                            ? "active"
                                            : ""
                                    }

                                    onClick={() =>

                                        setFilter(item)

                                    }

                                >

                                    {item}

                                </button>

                            ))}

                        </div>

                    </div>


                    {/* DELIVERY CARDS */}

                    <div className="deliveries-grid">

                        {visibleOrders.map(order => (

                            <DeliveryCard

                                key={order._id}

                                order={order}

                                busy={busy}

                                acceptDelivery={acceptDelivery}

                                updateStatus={updateStatus}

                                openTracking={openTracking}

                            />

                        ))}

                    </div>


                    {/* EMPTY DELIVERIES */}

                    {!visibleOrders.length && (

                        <div className="destination-placeholder">

                            <span>📦</span>

                            <h3>No deliveries found</h3>

                            <p>

                                Your assigned orders will appear here.

                            </p>

                        </div>

                    )}

                </>

            )}


            {/* =================================
               LIVE GPS TRACKING SCREEN
            ================================= */}

            {trackingOrder && (

                <Tracking

                    key={trackingOrder._id}

                    order={trackingOrder}

                    admin={false}

                    riderMode={true}
                    autoStart={autoGPS}

                    onClose={closeTracking}

                />

            )}

        </section>

    );

}


/* ========================================
   DELIVERY ORDER CARD
======================================== */

function DeliveryCard({

    order,

    busy,

    acceptDelivery,

    updateStatus,

    openTracking,

    compact = false

}) {

    const [minutes, setMinutes] =
        useState(15);

    const [payment, setPayment] =
        useState("");

    const [proof, setProof] = useState(emptyProof);
    const [photoBusy, setPhotoBusy] = useState(false);
    const closed = isClosed(order);

    const index = stages.indexOf(
        order.status
    );

    const next = index >= 0
        ? stages[index + 1]
        : null;

    const canUpdate =

        !closed &&

        Boolean(order.acceptedAt) &&

        riderStatuses.includes(next);


    return (

        <article className="delivery-modern-card">


            {/* ORDER HEADER */}

            <div className="delivery-modern-header">

                <div>

                    <small>

                        Order #{orderNumber(order)}

                    </small>

                    <h3>

                        {order.name}

                    </h3>

                </div>

                <span className="destination-status">

                    {order.status}

                </span>

            </div>


            {/* DELIVERY INFORMATION */}

            <div className="delivery-modern-info">

                <span>

                    📍 {order.location}

                </span>

                <span>

                    {order.date} · {order.window}

                </span>

                {!compact && order.address && (

                    <p>{order.address}</p>

                )}

            </div>


            {closed && <DeliveryProof order={order}/>}
            {/* ACCEPTANCE STATUS */}

            <div className={`delivery-acceptance ${
                order.acceptedAt
                    ? "accepted"
                    : ""
            }`}>

                {order.acceptedAt

                    ? "✓ Delivery accepted"

                    : "Waiting for acceptance"}

            </div>


            {/* PAYMENT SUMMARY */}

            <div className="delivery-balance">

                <div>

                    <small>Total order</small>

                    <strong>

                        {money(order.total)}

                    </strong>

                </div>

                <div>

                    <small>Remaining balance</small>

                    <strong>

                        {money(balance(order))}

                    </strong>

                </div>

            </div>


            {/* ORDER DETAILS DROPDOWN */}

            <details className="delivery-order-details">

                <summary>

                    View order details

                </summary>

                {order.items?.map((item, index) => (

                    <div
                        className="delivery-product-row"
                        key={index}
                    >

                        <span>{item.name}</span>

                        <strong>

                            {item.quantity} {item.unit}

                        </strong>

                    </div>

                ))}

            </details>


            {/* CUSTOMER ACTIONS */}

            {!closed && (

                <div className="delivery-card-actions">

                    {!compact &&
                        valid(order.deliveryLocation) && (

                        <a

                            className="destination-secondary"

                            href={`https://www.google.com/maps/dir/?api=1&destination=${order.deliveryLocation.latitude},${order.deliveryLocation.longitude}`}

                            target="_blank"

                            rel="noopener noreferrer"

                        >

                            Get directions

                        </a>

                    )}

                    {!compact && order.phone && (

                        <a

                            className="destination-secondary"

                            href={`tel:${order.phone}`}

                        >

                            Call customer

                        </a>

                    )}

                    {activeStatus(order.status) &&
                        order.acceptedAt && (

                        <button

                            type="button"

                            className="destination-primary"

                            disabled={busy}

                            onClick={() =>

                                openTracking(order)

                            }

                        >

                            ◎ Open live GPS tracking

                        </button>

                    )}

                </div>

            )}


            {/* ACCEPT DELIVERY BUTTON */}

            {!order.acceptedAt &&
                !closed &&
                (

                <button

                    type="button"

                    className="destination-primary"

                    disabled={busy}

                    onClick={() =>

                        acceptDelivery(order)

                    }

                >

                    {busy

                        ? "Please wait..."

                        : "Accept delivery"}

                </button>

            )}


            {/* WAIT FOR ADMIN */}

            {order.acceptedAt &&

                ["Pending", "Confirmed"]
                    .includes(order.status) && (

                <small className="delivery-waiting">

                    Waiting for the shop to prepare this order.

                </small>

            )}


            {/* UPDATE DELIVERY STATUS */}

            {canUpdate && (

                <div className="delivery-status-controls">


                    {/* ESTIMATED DELIVERY TIME */}

                    {next === "Out for delivery" && (

                        <label>

                            Estimated delivery minutes

                            <input

                                type="number"

                                min="1"

                                max="360"

                                value={minutes}

                                disabled={busy}

                                onChange={event =>

                                    setMinutes(event.target.value)

                                }

                            />

                        </label>

                    )}


                    {/* PAYMENT CONFIRMATION */}

                    {next === "Delivered" && (

                        <label>

                            Payment collected

                            <select

                                value={payment}

                                disabled={busy}

                                onChange={event =>

                                    setPayment(event.target.value)

                                }

                            >

                                <option value="">

                                    Select payment status

                                </option>

                                <option value="paid">

                                    Fully paid

                                </option>

                                {order.paymentStatus !== "Paid" &&
                                    !order.creditApproved && (

                                    <option value="cod">

                                        COD unpaid

                                    </option>

                                )}

                                {order.paymentStatus !== "Paid" &&
                                    order.creditApproved && (

                                    <option value="credit">

                                        Approved credit

                                    </option>

                                )}

                            </select>

                        </label>

                    )}


                    {next === "Delivered" && <ProofEditor value={proof} onChange={setProof} disabled={busy} onBusy={setPhotoBusy}/>}
                    {/* NEXT DELIVERY ACTION */}

                    <button

                        type="button"

                        className="destination-primary"

                        disabled={

                            busy ||

                            (
                                next === "Delivered" &&
                                (!payment || !proofReady(proof) || photoBusy)
                            )

                        }

                        onClick={() =>

                            updateStatus(
                                order,
                                minutes,
                                payment, proof
                            )

                        }

                    >

                        {busy

                            ? "Updating..."

                            : next === "Out for delivery"

                                ? "Start delivery"

                                : next === "Arrived"

                                    ? "Confirm arrival"

                                    : next === "Delivered"

                                        ? "Complete delivery"

                                        : `Mark ${next}`}

                    </button>

                </div>

            )}

        </article>

    );

}
