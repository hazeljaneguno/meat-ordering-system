import React, { useState } from "react";

import { api } from "../services/api";

import {
    money,
    stages
} from "../utils/constants";

import "../styles/orders.css";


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

    async function updateStatus(order) {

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
                        status: nextStatus
                    }

                );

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

            <div className="orders-list">

                {orders.map(order => {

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


                            {/* ADMIN DELIVERY CONTROL */}

                            {admin && nextStatus && (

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