import {
    RiderAssignment,
    canAssignRider
} from "../admin/Riders";
import DeliveryProof, { ProofEditor, emptyProof, proofReady } from "../delivery/DeliveryProof";
import Tracking, { activeStatus, canAddPin, valid } from "../delivery/Tracking";
import React, { useState, useEffect } from "react";

import { api } from "../services/api";
import { createPortal } from "react-dom";
import {
    money,
    stages,
    getStatusLabel,
    getStatusInfo
} from "../utils/constants";

import "../styles/orders.css";
import "../styles/order-payments.css";


/* ========================================
   ORDERS COMPONENT
======================================== */

export default function Orders({
    user,
    tab,
    T,
    orders = [],
    admin,
    run,
    refresh
}) {

/* ========================================
   ORDER STATES
======================================== */

const [updating, setUpdating] = useState(null);
const [trackingOrder,setTrackingOrder] = useState(null);

const [expanded, setExpanded] = useState({});

const [filter, setFilter] = useState("All");

const [statusFilter, setStatusFilter] = useState("All");

const [search, setSearch] = useState("");

const [delivery, setDelivery] = useState(null);

const [choice, setChoice] = useState("");
const [proof,setProof] = useState(emptyProof);
const [photoBusy,setPhotoBusy] = useState(false);

/* MOBILE PAYMENT MENU */

const [paymentMenuOpen, setPaymentMenuOpen] = useState(false);
/* ========================================
   LOCK PAGE SCROLL WHEN PAYMENT MENU OPENS
======================================== */

useEffect(() => {

    if (!paymentMenuOpen) return;

    const scrollY = window.scrollY;

    const previousStyles = {
        position: document.body.style.position,
        top: document.body.style.top,
        width: document.body.style.width,
        overflow: document.body.style.overflow
    };

    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";

    return () => {

        Object.assign(
            document.body.style,
            previousStyles
        );

        window.scrollTo(0, scrollY);

    };

}, [paymentMenuOpen]);
    const balance = o => Math.max(0, Math.round(Number(o.total)*100) - Math.round(Number(o.amountPaid || 0)*100))/100;
    const verified = o => ["Unpaid", "Partially paid", "Overdue", "Paid"].includes(o.paymentStatus);
    const unpaid = o => o.status === "Delivered" && verified(o) && balance(o)>0;
    const manilaDate = value => {
        const date = new Date(value);
        if (!Number.isFinite(date.getTime())) return "";
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit"
        }).formatToParts(date);
        const part = type => parts.find(p => p.type === type)?.value;
        return `${part("year")}-${part("month")}-${part("day")}`;
    };
    const overdue = o => unpaid(o) && !!o.paymentDueDate &&
        !!manilaDate(o.paymentDueDate) && manilaDate(o.paymentDueDate) < manilaDate(new Date());

    const statusOptions = [...new Set(["All", ...stages, ...orders.map(o => o.status).filter(Boolean)])];
    const paymentOptions = ["All", "Unpaid", "Partially paid", "Overdue", "Paid", "Unverified"];
    function matchesPayment(o, value) {
        switch (value) {
            case "Unpaid": return unpaid(o);
            case "Partially paid": return unpaid(o) && Number(o.amountPaid || 0) > 0;
            case "Overdue": return overdue(o);
            case "Paid": return o.paymentStatus === "Paid";
            case "Unverified": return !verified(o);
            default: return true;
        }
    }
    const statusCount = status => orders.filter(o => status === "All" || o.status === status).length;
    const paymentCount = status => orders.filter(o => matchesPayment(o, status)).length;
    const keyword = search.trim().toLowerCase();
    const visible = orders.filter(o =>
        (statusFilter === "All" || o.status === statusFilter) &&
        matchesPayment(o, filter) &&
        [o._id, o.name, o.phone, o.location, o.address, o.status]
            .map(v => String(v ?? "")).join(" ").toLowerCase().includes(keyword)
    );

    async function paymentAction(order, body, reminder = false) {
        if (!admin || updating) return;
        setUpdating(order._id);
        try { await run(async () => {
            await api(`/admin/orders/${order._id}/${reminder ? "reminder" : "payment"}`, reminder ? "POST" : "PATCH", body);
            await refresh();
        }); } finally { setUpdating(null); }
    }


    /* ========================================
       TOGGLE ORDER DETAILS
    ======================================== */

    function toggleDetails(id) {

        setExpanded(previous => ({

            ...previous,

            [id]: !previous[id]

        }));

    }


    /* ========================================
       UPDATE DELIVERY STATUS
    ======================================== */

    async function updateStatus(order, confirmation) {

        if (!admin || updating) return;

        const currentIndex = stages.indexOf(
            order.status
        );

        if (
            currentIndex < 0 ||
            currentIndex >= stages.length - 1
        ) {
            return;
        }

        const nextStatus = stages[currentIndex + 1];
        if (order.assignedRider && !["Confirmed", "Preparing"].includes(nextStatus)) {
            window.alert("The assigned rider manages delivery progress.");
            return;
        }
        if (nextStatus === "Delivered" && !confirmation) {
            setDelivery(order._id); setChoice(""); setProof(emptyProof()); return;
        }
        if (nextStatus === "Delivered" && !proofReady(proof)) return;
        const confirmed = window.confirm(
            `Update ${order.name}'s order to "${nextStatus}"?`
        );

        if (!confirmed) return;
        let estimatedDeliveryMinutes;
        if(nextStatus === "Out for delivery") {
            const value=window.prompt("Estimated delivery minutes (1–360)","15");
            if(value===null)return;
            estimatedDeliveryMinutes=Number(value);
            if(!Number.isInteger(estimatedDeliveryMinutes)||estimatedDeliveryMinutes<1||estimatedDeliveryMinutes>360){window.alert("Enter 1–360 minutes");return;}
        }

        setUpdating(order._id);

        try {

            await run(async () => {

                await api(

                    `/admin/orders/${order._id}/status`,

                    "PATCH",

                    {
                        status: nextStatus, ...(estimatedDeliveryMinutes ? {estimatedDeliveryMinutes} : {}), ...(confirmation ? { paymentConfirmation: confirmation, deliveryProof: proof } : {})
                    }

                );

                setDelivery(null);
                await refresh();

            });

        } finally {

            setUpdating(null);

        }

    }


    /* ========================================
       CHECK ACTIVE PAGE
    ======================================== */

    if (!["Orders", "My orders"].includes(tab)) {
        return null;
    }


    /* ========================================
       REQUIRE AUTHENTICATION
    ======================================== */

    if (!user) {

        return (

            <section className="orders-empty">

                <h2>My orders</h2>

                <p>
                    Sign in to view and track your orders.
                </p>

                <button onClick={() => T("Login")}>
                    Sign in
                </button>

            </section>

        );

    }


    /* ========================================
       ORDERS INTERFACE
    ======================================== */

    return (

        <section className="orders-page">
{trackingOrder && <Tracking key={trackingOrder._id} order={trackingOrder} admin={admin} onClose={()=>{setTrackingOrder(null);refresh();}}/>}

            <div className="orders-heading">

                <div>

                    <h2>
                        {admin
                            ? "Order management"
                            : "My orders"}
                    </h2>

                    <p>
                        {admin
                            ? "Manage customer orders and deliveries."
                            : "View and track your Sunday deliveries."}
                    </p>

                </div>

                <span className="orders-count">

                    {orders.length} orders

                </span>

            </div>


{/* =====================================
    ORDER MANAGEMENT LAYOUT
===================================== */}

<div className="orders-layout">

    {/* =================================
        LEFT SIDEBAR
    ================================= */}

    <aside className="orders-sidebar">

        <h3>Order status</h3>

        <div className="order-status-filters">

            {statusOptions.map(status => (

                <button
                    key={status}
                    type="button"

                    className={
                        statusFilter === status
                            ? "active"
                            : ""
                    }

                    aria-pressed={
                        statusFilter === status
                    }

                    onClick={() => {

    setStatusFilter(status);

    setFilter("All");

    setPaymentMenuOpen(false);

}}
                >

                    <span>
                        {status === "All"
    ? "All orders"
    : getStatusLabel(status)}
                    </span>

                    <small>
                        {statusCount(status)}
                    </small>

                </button>

            ))}

        </div>

    </aside>


    {/* =================================
        RIGHT CONTENT
    ================================= */}

    <div className="orders-content">

        {/* SEARCH AND PAYMENT FILTER */}

        <div className="orders-toolbar">

            <input
                type="search"
                placeholder="Search orders..."
                aria-label="Search orders"

                value={search}

                onChange={event =>
                    setSearch(event.target.value)
                }
            />

{/* DESKTOP PAYMENT DROPDOWN */}

<select
    className="desktop-payment-select"
    aria-label="Payment status"
    value={filter}
    onChange={event => setFilter(event.target.value)}
>
    {paymentOptions.map(status => (

        <option key={status} value={status}>

            {status === "All"
                ? "All payments"
                : status}

            {" "}({paymentCount(status)})

        </option>

    ))}
</select>


{/* MOBILE PAYMENT BUTTON */}

<button
    type="button"
    className="mobile-payment-select"
    aria-haspopup="dialog"
    aria-expanded={paymentMenuOpen}
    onClick={() => setPaymentMenuOpen(true)}
>

    <span>
        {filter === "All"
            ? "All payments"
            : filter}

        {" "}({paymentCount(filter)})
    </span>

    <span className="payment-chevron">⌄</span>

</button>


{/* MOBILE PAYMENT OPTIONS */}

{paymentMenuOpen && createPortal (

    <div
        className="payment-menu-overlay"
        onClick={() => setPaymentMenuOpen(false)}
    >

        <section
            className="payment-menu-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-menu-title"
            onClick={event => event.stopPropagation()}
        >

            <div className="payment-menu-handle" />

            <div className="payment-menu-heading">

                <h3 id="payment-menu-title">
                    Payment status
                </h3>

                <button
                    type="button"
                    aria-label="Close payment options"
                    onClick={() => setPaymentMenuOpen(false)}
                >
                    ×
                </button>

            </div>

            <div className="payment-menu-options">

                {paymentOptions.map(status => (

                    <button
                        key={status}
                        type="button"
                        aria-pressed={filter === status}
                        className={
                            filter === status
                                ? "active"
                                : ""
                        }
                        onClick={() => {

                            setFilter(status);

                            setPaymentMenuOpen(false);

                        }}
                    >

                        <span className="payment-radio">
                            {filter === status && <span />}
                        </span>

                        <span className="payment-option-name">

                            {status === "All"
                                ? "All payments"
                                : status}

                        </span>

                        <small>
                            {paymentCount(status)}
                        </small>

                    </button>

                ))}

            </div>

        </section>

    </div>,

    document.body

)}

        </div>


        {/* RESET FILTERS */}

        {(
            statusFilter !== "All" ||
            filter !== "All" ||
            search.trim()
        ) && (

            <button
                type="button"
                className="reset-order-filters"

                onClick={() => {

                    setStatusFilter("All");

                    setFilter("All");

                    setSearch("");

                }}
            >

                Reset filters

            </button>

        )}


        {/* OUTSTANDING BALANCE */}

        {admin && (

            <div className="orders-outstanding">

                <span>
                    Outstanding delivered balance
                </span>

                <strong>

                    {money(

                        orders
                            .filter(unpaid)
                            .reduce(
                                (total, order) =>
                                    total + balance(order),
                                0
                            )

                    )}

                </strong>

            </div>

        )}


        {/* RESULTS HEADING */}

        <div className="orders-result-heading">

            <h3>

                {statusFilter === "All"
                    ? "All orders"
                    : statusFilter}

                {" "}({visible.length})

            </h3>

        </div>


        {/* EMPTY RESULTS */}

        {!visible.length && (

            <div className="orders-empty">

                <div className="orders-empty-icon">
                    📦
                </div>

                <h3>

                    {orders.length === 0
                        ? "No orders yet"
                        : "No matching orders"}

                </h3>

                <p>

                    {orders.length === 0
                        ? "Orders will appear here."
                        : "No orders match your selected filters."}

                </p>

                {!admin && orders.length === 0 && (

                    <button
                        type="button"
                        onClick={() => T("Shop")}
                    >
                        Browse products
                    </button>

                )}

            </div>

        )}


        {/* ORDER LIST */}

        <div className="orders-list">

                {visible.map(order => {

                    const currentIndex = stages.indexOf(
                        order.status
                    );

                    const nextStatus =
                        currentIndex >= 0
                            ? stages[currentIndex + 1]
                            : null;

                    const riderManaged = Boolean(order.assignedRider) && !["Confirmed", "Preparing"].includes(nextStatus);

                    const isExpanded =
                        expanded[order._id];

                    const isUpdating =
                        updating === order._id;


                    return (

                        <article
                            className="order-card"
                            key={order._id}
                        >

                            {/* ORDER HEADER */}

                            <div className="order-header">

                                <div>

                                    <small className="order-id">

                                        Order #
                                        {String(order._id)
                                            .slice(-8)
                                            .toUpperCase()}

                                    </small>

                                    <h3>{order.name}</h3>

                                </div>

                               <span
    className="order-status"
    style={{
        color: getStatusInfo(order.status).color,
        background: getStatusInfo(order.status).background
    }}
>

    {getStatusInfo(order.status).icon}

    {" "}

    {getStatusLabel(order.status)}

</span>

                            </div>


                            {/* ORDER TOTAL */}

                            <div className="order-total">

                                <span>Total payment</span>

                                <strong>
                                    {money(order.total)}
                                </strong>

                            </div>


  
{/* ========================================
    DELIVERY RIDER ASSIGNMENT
======================================== */}

{admin && (

    <details className="rider-assignment">

        <summary>

            {order.assignedRider

                ? `Delivery rider: ${
                    order.assignedRider?.name ||
                    order.assignedRiderName ||
                    "Assigned"
                }`

                : canAssignRider(order)

                    ? "Assign delivery rider — Unassigned"

                    : "Delivery rider — Unassigned"

            }

            {order.acceptedAt

                ? " · Accepted"

                : ""

            }

        </summary>


        {/* RIDER ASSIGNMENT COMPONENT */}

        <RiderAssignment

            key={order._id}

            order={order}

            refresh={refresh}

        />

    </details>

)}

                            {!admin && <div className="proof-panel"><small>{order.status === "Delivered" ? "Delivered by" : "Your delivery rider"}</small><strong>{order.assignedRider?.name || "Rider information unavailable"}</strong></div>}
                            {order.status === "Delivered" && <DeliveryProof order={order}/>}
                            {(activeStatus(order.status) || canAddPin(order,admin) || (admin && valid(order.deliveryLocation))) && <button type="button" className="track-order-button" onClick={()=>setTrackingOrder(order)}>{canAddPin(order,admin)?"Add delivery location":admin?"Delivery map / GPS":"Track delivery"}</button>}
                            <button type="button" className="order-details-toggle" aria-expanded={!!isExpanded} aria-controls={`details-${order._id}`} onClick={() => toggleDetails(order._id)}>
                                <span>{isExpanded ? "Hide order details" : "View order details"}</span><span aria-hidden="true">{isExpanded ? "⌃" : "⌄"}</span>
                            </button>
                            {isExpanded && <div className="order-expanded-details" id={`details-${order._id}`}>
                            {/* DELIVERY INFORMATION */}

                            <div className="order-delivery">

                                <div>

                                    <span>Delivery date</span>

                                    <strong>{order.date}</strong>

                                </div>

                                <div>

                                    <span>Location</span>

                                    <strong>
                                        {order.location}
                                    </strong>

                                </div>

                                <div>

                                    <span>Delivery time</span>

                                    <strong>
                                        {order.window}
                                    </strong>

                                </div>

                            </div>


                            {/* CUSTOMER ADDRESS */}

                            <div className="order-address">

                                <h4>Delivery address</h4>

                                <p>{order.address}</p>

                                <p>
                                    Contact: {order.phone}
                                </p>

                            </div>


{/* =====================================
    DELIVERY PROGRESS
===================================== */}

<div className="order-progress">

    {/* PROGRESS HEADING */}

    <div className="progress-heading">

        <strong>Delivery progress</strong>

        <small>
            {currentIndex >= 0
                ? Math.round(
                    ((currentIndex + 1) /
                    stages.length) * 100
                )
                : 0}%
        </small>

    </div>


    {/* PROGRESS BAR */}

    <div
        className="progress-track"
        role="progressbar"
        aria-label="Delivery progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={
            currentIndex >= 0
                ? Math.round(
                    ((currentIndex + 1) /
                    stages.length) * 100
                )
                : 0
        }
    >

        <div
            className="progress-fill"
            style={{
                width: `${
                    currentIndex >= 0
                        ? ((currentIndex + 1) /
                            stages.length) * 100
                        : 0
                }%`
            }}
        />

    </div>


    {/* CURRENT STATUS */}

    <div
        className="current-delivery-status"
        style={{
            background:
                getStatusInfo(order.status).background,

            color:
                getStatusInfo(order.status).color
        }}
    >

        <div className="current-status-icon">

            {getStatusInfo(order.status).icon}

        </div>

        <div className="current-status-info">

            <strong>
                {getStatusLabel(order.status)}
            </strong>

            <p>
                {getStatusInfo(order.status).description}
            </p>

        </div>

    </div>


    {/* DELIVERY TRACKING TIMELINE */}

    {currentIndex >= 0 && (

        <div className="delivery-timeline">

            {stages.map((stage, index) => {

                const completed =
                    index < currentIndex;

                const current =
                    index === currentIndex;

                return (

                    <div
                        key={stage}
                        className={`delivery-step ${
    completed || (current && stage === "Delivered")
        ? "completed"
        : current
            ? "current"
            : "waiting"
}`}
                        aria-current={
                            current ? "step" : undefined
                        }
                    >

                        <div className="delivery-step-icon">

                            {completed
                                ? "✓"
                                : getStatusInfo(stage).icon}

                        </div>

                        <div className="delivery-step-content">

                            <strong>
                                {getStatusLabel(stage)}
                            </strong>

                            {current && (

                                <small>
                                    Current status
                                </small>

                            )}

                        </div>

                    </div>

                );

            })}

        </div>

    )}

</div>


                            {/* ORDERED PRODUCTS */}

                            {true && (

                                <div className="order-items">

                                    <h4>Ordered products</h4>

                                    {(order.items || []).map(
                                        (item, index) => (

                                            <div
                                                className="order-item"
                                                key={index}
                                            >

                                                <div>

                                                    <strong>
                                                        {item.name}
                                                    </strong>

                                                    <small>
                                                        {item.quantity}
                                                        {" "}
                                                        {item.unit}
                                                    </small>

                                                </div>

                                                {item.price != null && (

                                                    <strong>

                                                        {money(
                                                            item.price *
                                                            item.quantity
                                                        )}

                                                    </strong>

                                                )}

                                            </div>

                                        )
                                    )}

                                </div>

                            )}


                            <section className="order-payment-panel">
                                <h4>Payment information</h4>
                                <div className="order-payment-row"><span>Status</span><strong>{overdue(order) ? "Overdue" : order.paymentStatus || "Unverified"}</strong></div>
                                <div className="order-payment-row"><span>Amount received</span><strong>{verified(order) ? money(order.amountPaid || 0) : "Not verified"}</strong></div>
                                <div className="order-payment-row"><span>Remaining balance</span><strong>{verified(order) ? money(balance(order)) : "Not verified"}</strong></div>
                                <div className="order-payment-row"><span>Payment terms</span><strong>{order.creditApproved && order.paymentMethod === "credit" ? "Pay after one week" : "Cash on delivery"}</strong></div>
                                {order.paymentDueDate && <div className="order-payment-row"><span>Due date</span><strong>{new Date(order.paymentDueDate).toLocaleDateString("en-PH", {timeZone:"Asia/Manila", dateStyle:"medium"})}</strong></div>}
                                {admin && order.status === "Delivered" && order.paymentStatus !== "Paid" && <div className="order-payment-actions">
                                    <button type="button" disabled={updating!==null} onClick={()=>{if(window.confirm("Confirm the full remaining payment was received?")) paymentAction(order,{paymentStatus:"Paid"});}}>Mark fully paid</button>
                                    {unpaid(order) && <button type="button" disabled={updating!==null} onClick={()=>{const value=window.prompt("Actual cash received (PHP)"); if(value===null)return; const amount=Number(value); if(Number.isFinite(amount)&&amount>0&&amount<=balance(order)) paymentAction(order,{amount}); else window.alert("Enter a valid payment amount.");}}>Record partial payment</button>}
                                    {unpaid(order) && order.paymentDueDate && <button type="button" disabled={updating!==null} onClick={()=>paymentAction(order,{},true)}>Send reminder</button>}
                                </div>}
                            </section>
                            </div>}
                            {admin && !riderManaged && nextStatus === "Delivered" && delivery === order._id && <section className="order-payment-panel">
                                <h4>Confirm delivery and payment</h4>
                                <ProofEditor key={order._id} value={proof} onChange={setProof} disabled={updating!==null} onBusy={setPhotoBusy}/>
                                <p>Choose the actual payment received before completing delivery.</p>
                                {[["paid","Fully paid"],["cod","Unpaid balance — due today"],["credit","Unpaid balance — pay after one week"]].filter(([v])=>v==="paid" || order.paymentStatus!=="Paid").map(([v,label])=><label className="order-payment-choice" key={v}><input type="radio" name={`payment-${order._id}`} checked={choice===v} onChange={()=>setChoice(v)} disabled={updating!==null}/>{label}</label>)}
                                <div className="order-payment-actions"><button type="button" disabled={updating!==null} onClick={()=>setDelivery(null)}>Cancel</button><button type="button" disabled={!choice || updating!==null || photoBusy || !proofReady(proof)} onClick={()=>updateStatus(order,choice)}>Confirm delivery</button></div>
                            </section>}


{/* ORDER ACTION BUTTONS */}

<div className="order-button-grid">

    {/* UPDATE DELIVERY STATUS */}
    {admin && nextStatus && riderManaged && (
        <div className="rider-handoff" role="status">
            <strong>{order.acceptedAt ? "Delivery managed by rider" : "Waiting for rider acceptance"}</strong>
            <span>{order.assignedRider?.name || "Assigned rider"} · {order.status === "Preparing" ? "Rider will start delivery when ready" : order.status}</span>
        </div>
    )}

    {admin && nextStatus && !riderManaged && delivery !== order._id && (

        <button
            type="button"
            className="update-status-button"
            disabled={updating !== null}
            onClick={() => updateStatus(order)}
        >

            {isUpdating ? (

                "Updating..."

            ) : (

                <>

                    <span className="next-status-icon">
                        {getStatusInfo(nextStatus).icon}
                    </span>

                    <span>
                        Mark {getStatusLabel(nextStatus)}
                    </span>

                </>

            )}

        </button>

    )}

</div>

{admin && nextStatus && !riderManaged && delivery !== order._id && (

    <small className="order-action-note">
        This update may notify the customer.
    </small>

)}

                        </article>

                    );

                })}

            </div>

        </div> {/* orders-content */}
    </div> {/* orders-layout */}

        </section>

    );

}