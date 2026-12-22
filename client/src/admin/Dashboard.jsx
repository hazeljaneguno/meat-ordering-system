import React, { useMemo } from "react";

import { money } from "../utils/constants";

import "../styles/dashboard.css";


/* ========================================
   ADMIN DASHBOARD
======================================== */

export default function Dashboard({

    tab,
    T,
    admin,
    products = [],
    orders = [],
    schedules = []

}) {

    /* ====================================
       DASHBOARD STATISTICS
    ==================================== */

    const stats = useMemo(() => {

        const availableProducts = products.filter(
            p => p.available !== false && p.stock > 0
        );

        const removedProducts = products.filter(
            p => p.available === false
        );

        const deliveredOrders = orders.filter(
            o => o.status === "Delivered"
        );

        const pendingOrders = orders.filter(
            o => o.status === "Pending"
        );

        const activeOrders = orders.filter(
            o => ![
                "Pending",
                "Delivered",
                "Cancelled",
                "Rejected"
            ].includes(o.status)
        );

        const lowStock = products.filter(
            p => p.available !== false &&
                 p.stock <= 5
        );

        const sales = deliveredOrders.reduce(
            (sum, order) =>
                sum + Number(order.total || 0),
            0
        );

        const verified = orders.filter(o => ["Unpaid", "Partially paid", "Overdue", "Paid"].includes(o.paymentStatus));
        const collected = verified.reduce((n,o)=>n+Math.round(Number(o.amountPaid || 0)*100),0)/100;
        const outstanding = verified.filter(o=>o.status === "Delivered" && o.paymentStatus !== "Paid").reduce((n,o)=>n+Math.max(0,Math.round(Number(o.total)*100)-Math.round(Number(o.amountPaid||0)*100)),0)/100;
        return {
            collected, outstanding,

            availableProducts,
            removedProducts,
            deliveredOrders,
            pendingOrders,
            activeOrders,
            lowStock,
            sales

        };

    }, [products, orders]);


    /* ====================================
       STATISTIC CARDS
    ==================================== */

    const cards = [
        {title:"Recorded payments",value:money(stats.collected),icon:"₱",color:"green",page:"Orders"},
        {title:"Outstanding delivered balance",value:money(stats.outstanding),icon:"₱",color:"orange",page:"Orders"},

        {
            title: "Delivered order value",
            value: money(stats.sales),
            icon: "₱",
            color: "green",
            page: "Orders"
        },

        {
            title: "Total orders",
            value: orders.length,
            icon: "📦",
            color: "blue",
            page: "Orders"
        },

        {
            title: "Pending orders",
            value: stats.pendingOrders.length,
            icon: "🕒",
            color: "orange",
            page: "Orders"
        },

        {
            title: "Active deliveries",
            value: stats.activeOrders.length,
            icon: "🚚",
            color: "purple",
            page: "Orders"
        },

        {
            title: "Available products",
            value: stats.availableProducts.length,
            icon: "🥩",
            color: "red",
            page: "Products"
        },

        {
            title: "Removed products",
            value: stats.removedProducts.length,
            icon: "📁",
            color: "gray",
            page: "Removed"
        }

    ];


    /* ====================================
       NEXT SUNDAY
    ==================================== */

    const local = new Date(
        Date.now() + 8 * 60 * 60 * 1000
    );

    const days = (7 - local.getUTCDay()) % 7 || 7;

    local.setUTCDate(
        local.getUTCDate() + days
    );

    const nextSunday = local.toISOString().slice(0, 10);

    const deliveryDate = local.toLocaleDateString(
        "en-PH",
        {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC"
        }
    );


    /* ====================================
       DELIVERY ORDERS
    ==================================== */

    const deliveryOrders = orders.filter(
        order =>
            String(order.date).slice(0, 10) === nextSunday &&
            !["Cancelled", "Rejected"].includes(order.status)
    );


    /* ====================================
       RECENT ORDERS
    ==================================== */

    const recentOrders = useMemo(() => {

        return [...orders]

            .sort((a, b) =>
                new Date(b.createdAt || b.date) -
                new Date(a.createdAt || a.date)
            )

            .slice(0, 5);

    }, [orders]);


    /* ====================================
       FORMAT DELIVERY TIME
    ==================================== */

    function formatTime(value) {

        if (!value) return "";

        const [hour, minute] = value
            .split(":")
            .map(Number);

        if (
            !Number.isFinite(hour) ||
            !Number.isFinite(minute)
        ) {
            return value;
        }

        return `${hour % 12 || 12}:${String(minute)
            .padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;

    }


    /* ====================================
       CHECK ACTIVE PAGE
    ==================================== */

    if (tab !== "Dashboard" || !admin) {
        return null;
    }


    /* ====================================
       DASHBOARD INTERFACE
    ==================================== */

    return (

        <section className="dashboard-page">

            {/* DASHBOARD HEADER */}

            <div className="dashboard-heading">

                <div>

                    <h1>Admin dashboard</h1>

                    <p>
                        Manage your products, orders
                        and Sunday deliveries.
                    </p>

                </div>

                <div className="dashboard-date">

                    {new Date().toLocaleDateString(
                        "en-PH",
                        {
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                            timeZone: "Asia/Manila"
                        }
                    )}

                </div>

            </div>


            {/* STATISTIC CARDS */}

            <div className="dashboard-stats">

                {cards.map(card => (

                    <button
                        type="button"
                        key={card.title}
                        className="dashboard-stat-card"
                        onClick={() => T(card.page)}
                    >

                        <div
                            className={
                                `dashboard-stat-icon ${card.color}`
                            }
                        >
                            {card.icon}
                        </div>

                        <div className="dashboard-stat-info">

                            <span>{card.title}</span>

                            <strong>{card.value}</strong>

                        </div>

                    </button>

                ))}

            </div>


            {/* QUICK ACTIONS */}

            <section className="dashboard-panel">

                <h2>Quick actions</h2>

                <div className="dashboard-actions">

                    <button
                        type="button"
                        onClick={() => T("Products")}
                    >
                        + Add product
                    </button>

                    <button
                        type="button"
                        onClick={() => T("Removed")}
                    >
                        Restore products
                    </button>

                    <button
                        type="button"
                        onClick={() => T("Orders")}
                    >
                        Manage orders
                    </button>

                    <button
                        type="button"
                        onClick={() => T("Schedules")}
                    >
                        Delivery schedules
                    </button>

                </div>

            </section>


            <div className="dashboard-columns">

                {/* SUNDAY DELIVERIES */}

                <section className="dashboard-panel">

                    <div className="dashboard-panel-heading">

                        <div>

                            <h2>Upcoming deliveries</h2>

                            <p>{deliveryDate}</p>

                        </div>

                        <span>🚚</span>

                    </div>

                    {schedules
                        .filter(s => s.available !== false)
                        .map(schedule => {

                            const locationOrders =
                                deliveryOrders.filter(
                                    order =>
                                        order.location === schedule.name
                                );

                            const amount = locationOrders.reduce(
                                (sum, order) =>
                                    sum + Number(order.total || 0),
                                0
                            );

                            return (

                                <article
                                    className="dashboard-delivery-card"
                                    key={schedule._id}
                                >

                                    <div className="dashboard-delivery-name">

                                        <strong>
                                            {schedule.name}
                                        </strong>

                                        <span>

                                            {formatTime(schedule.start)}

                                            {" – "}

                                            {formatTime(schedule.end)}

                                        </span>

                                    </div>

                                    <div className="dashboard-delivery-total">

                                        <strong>
                                            {locationOrders.length} orders
                                        </strong>

                                        <span>{money(amount)}</span>

                                    </div>

                                </article>

                            );

                        })}

                    {!schedules.some(s => s.available !== false) && (
                        <p>No active delivery locations.</p>
                    )}

                    <button
                        type="button"
                        className="dashboard-view-button"
                        onClick={() => T("Orders")}
                    >
                        View delivery orders →
                    </button>

                </section>


                {/* INVENTORY ALERTS */}

                <section className="dashboard-panel">

                    <div className="dashboard-panel-heading">

                        <div>

                            <h2>Inventory alerts</h2>

                            <p>
                                Products that need restocking
                            </p>

                        </div>

                        <span>📦</span>

                    </div>

                    {stats.lowStock.length === 0 ? (

                        <div className="dashboard-empty">

                            <strong>✓ Stock looks good</strong>

                            <p>No low-stock products.</p>

                        </div>

                    ) : (

                        stats.lowStock.map(product => (

                            <div
                                className="dashboard-stock-item"
                                key={product._id}
                            >

                                <div>

                                    <strong>{product.name}</strong>

                                    <small>{product.category}</small>

                                </div>

                                <span
                                    className={
                                        Number(product.stock) === 0
                                            ? "stock-out"
                                            : "stock-low"
                                    }
                                >

                                    {Number(product.stock) === 0

                                        ? "Out of stock"

                                        : `${product.stock} ${product.unit} left`}

                                </span>

                            </div>

                        ))

                    )}

                    <button
                        type="button"
                        className="dashboard-view-button"
                        onClick={() => T("Products")}
                    >
                        Manage inventory →
                    </button>

                </section>

            </div>


            {/* RECENT CUSTOMER ORDERS */}

            <section className="dashboard-panel">

                <div className="dashboard-panel-heading">

                    <div>

                        <h2>Recent orders</h2>

                        <p>Latest customer transactions</p>

                    </div>

                    <button
                        type="button"
                        className="dashboard-view-button"
                        onClick={() => T("Orders")}
                    >
                        View all →
                    </button>

                </div>

                {recentOrders.length === 0 ? (

                    <div className="dashboard-empty">

                        <h3>No orders yet</h3>

                        <p>
                            Customer orders will appear here.
                        </p>

                    </div>

                ) : (

                    <div className="dashboard-table-wrapper">

                        <table className="dashboard-table">

                            <thead>

                                <tr>

                                    <th>Order ID</th>
                                    <th>Customer</th>
                                    <th>Location</th>
                                    <th>Delivery date</th>
                                    <th>Amount</th>
                                    <th>Status</th>

                                </tr>

                            </thead>

                            <tbody>

                                {recentOrders.map(order => (

                                    <tr key={order._id}>

                                        <td>

                                            #
                                            {String(order._id)
                                                .slice(-6)
                                                .toUpperCase()}

                                        </td>

                                        <td>{order.name}</td>

                                        <td>{order.location}</td>

                                        <td>{order.date}</td>

                                        <td>

                                            <strong>
                                                {money(order.total)}
                                            </strong>

                                        </td>

                                        <td>

                                            <span
                                                className={
                                                    `dashboard-status ${
                                                        String(order.status)
                                                            .toLowerCase()
                                                            .replace(/\s+/g, "-")
                                                    }`
                                                }
                                            >
                                                {order.status}
                                            </span>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </section>

        </section>

    );

}