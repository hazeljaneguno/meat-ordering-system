import React, { useState } from "react";

import { api } from "../services/api";

import {
    money,
    stages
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

    const [updating, setUpdating] = useState(null);

    const [expanded, setExpanded] = useState({});
    const [filter, setFilter] = useState("All");
    const [delivery, setDelivery] = useState(null);
    const [choice, setChoice] = useState("");
    const balance = o => Math.max(0, Math.round(Number(o.total)*100) - Math.round(Number(o.amountPaid || 0)*100))/100;
    const verified = o => ["Unpaid", "Partially paid", "Overdue", "Paid"].includes(o.paymentStatus);
    const unpaid = o => o.status === "Delivered" && verified(o) && balance(o)>0;
    const overdue = o => unpaid(o) && o.paymentDueDate && new Date(o.paymentDueDate).getTime()<Date.now();
    const visible = orders.filter(o => filter === "All" || (filter === "Unpaid" && unpaid(o)) || (filter === "Overdue" && overdue(o)) || (filter === "Paid" && o.paymentStatus === "Paid") || (filter === "Unverified" && !verified(o)));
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

        if (nextStatus === "Delivered" && !confirmation) {
            setDelivery(order._id); setChoice(""); return;
        }
        const confirmed = window.confirm(
            `Update ${order.name}'s order to "${nextStatus}"?`
        );

        if (!confirmed) return;

        setUpdating(order._id);

        try {

            await run(async () => {

                await api(

                    `/admin/orders/${order._id}/status`,

                    "PATCH",

                    {
                        status: nextStatus, ...(confirmation ? { paymentConfirmation: confirmation } : {})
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


            {/* EMPTY ORDERS */}

            {orders.length === 0 && (

                <div className="orders-empty">

                    <h3>No orders yet</h3>

                    <p>
                        {admin
                            ? "Customer orders will appear here."
                            : "Your placed orders will appear here."}
                    </p>

                    {!admin && (

                        <button onClick={() => T("Shop")}>
                            Browse products
                        </button>

                    )}

                </div>

            )}


            {/* ORDER LIST */}

            <div className="order-payment-filters">
                { ["All", "Unpaid", "Overdue", "Paid", "Unverified"].map(f => <button type="button" key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>) }
            </div>
            {admin && <p>Outstanding delivered balance: <strong>{money(orders.filter(unpaid).reduce((n,o)=>n+balance(o),0))}</strong></p>}
            {!visible.length && orders.length>0 && <p>No matching orders.</p>}
            <div className="orders-list">

                {visible.map(order => {

                    const currentIndex = stages.indexOf(
                        order.status
                    );

                    const nextStatus =
                        currentIndex >= 0
                            ? stages[currentIndex + 1]
                            : null;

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
                                    className={
                                        `order-status ${
                                            String(order.status)
                                                .toLowerCase()
                                                .replace(/\s+/g, "-")
                                        }`
                                    }
                                >

                                    {order.status}

                                </span>

                            </div>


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


                            {/* DELIVERY PROGRESS */}

                            <div className="order-progress">

                                <div className="progress-heading">

                                    <strong>Delivery progress</strong>

                                    <small>
                                        {order.status}
                                    </small>

                                </div>

                                <div className="progress-track">

                                    <div
                                        className="progress-fill"
                                        style={{
                                            width: `${
                                                currentIndex >= 0
                                                    ? (
                                                        (currentIndex + 1) /
                                                        stages.length
                                                    ) * 100
                                                    : 0
                                            }%`
                                        }}
                                    />

                                </div>

                            </div>


                            {/* SHOW ORDER DETAILS */}

                            <button
                                type="button"
                                className="order-details-toggle"
                                aria-expanded={!!isExpanded}
                                onClick={() =>
                                    toggleDetails(order._id)
                                }
                            >

                                {isExpanded
                                    ? "Hide order details"
                                    : "View order details"}

                                <span>
                                    {isExpanded ? "−" : "+"}
                                </span>

                            </button>


                            {/* ORDERED PRODUCTS */}

                            {isExpanded && (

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


                            {/* ORDER TOTAL */}

                            <div className="order-total">

                                <span>Total payment</span>

                                <strong>
                                    {money(order.total)}
                                </strong>

                            </div>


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
                            {admin && nextStatus === "Delivered" && delivery === order._id && <section className="order-payment-panel">
                                <h4>Confirm delivery and payment</h4>
                                <p>Choose the actual payment received before completing delivery.</p>
                                {[["paid","Fully paid"],["cod","Unpaid balance — due today"],["credit","Unpaid balance — pay after one week"]].filter(([v])=>v==="paid" || order.paymentStatus!=="Paid").map(([v,label])=><label className="order-payment-choice" key={v}><input type="radio" name={`payment-${order._id}`} checked={choice===v} onChange={()=>setChoice(v)} disabled={updating!==null}/>{label}</label>)}
                                <div className="order-payment-actions"><button type="button" disabled={updating!==null} onClick={()=>setDelivery(null)}>Cancel</button><button type="button" disabled={!choice || updating!==null} onClick={()=>updateStatus(order,choice)}>Confirm delivery</button></div>
                            </section>}
                            {/* ADMIN DELIVERY CONTROL */}

                            {admin && nextStatus && delivery !== order._id && (

                                <div className="order-actions">

                                    <button
                                        type="button"
                                        className="update-status-button"
                                        disabled={updating !== null}
                                        onClick={() =>
                                            updateStatus(order)
                                        }
                                    >

                                        {isUpdating
                                            ? "Updating..."
                                            : `Mark ${nextStatus}`}

                                    </button>

                                    <small>
                                        This update may notify
                                        the customer.
                                    </small>

                                </div>

                            )}

                        </article>

                    );

                })}

            </div>

        </section>

    );

}