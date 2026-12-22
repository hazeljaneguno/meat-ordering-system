import React from "react";

import Checkout from "./Checkout";

import { money } from "../utils/constants";

import "../styles/cart.css";


/* ========================================
   CART COMPONENT
======================================== */

export default function Cart({

    user,
    tab,
    T,
    schedules,
    C,
    run,
    refresh,
    entries = [],
    total = 0

}) {

    /* ========================================
       UPDATE PRODUCT QUANTITY
    ======================================== */

    function updateQuantity(product, value) {

        const quantity = Number(value);

        if (!Number.isFinite(quantity)) return;

        const stock = Number(product.stock);

        const step = product.unit === "kg"
            ? 0.25
            : 1;

        const maximum = Math.floor(
            stock / step
        ) * step;

        const validQuantity = Math.max(
            0,
            Math.min(
                maximum,
                Math.round(quantity / step) * step
            )
        );

        C(previous => {

            const updated = { ...previous };

            if (validQuantity === 0) {

                delete updated[product._id];

            } else {

                updated[product._id] = validQuantity;

            }

            return updated;

        });

    }


    /* ========================================
       REMOVE PRODUCT
    ======================================== */

    function removeProduct(id) {

        C(previous => {

            const updated = { ...previous };

            delete updated[id];

            return updated;

        });

    }


    /* ========================================
       CHECK ACTIVE PAGE
    ======================================== */

    if (tab !== "Cart") {
        return null;
    }


    /* ========================================
       EMPTY CART
    ======================================== */

    if (entries.length === 0) {

        return (

            <section className="cart-empty">

                <div className="cart-empty-icon">
                    🛒
                </div>

                <h2>Your cart is empty</h2>

                <p>
                    Browse our available products
                    and add something to your cart.
                </p>

                <button
                    type="button"
                    onClick={() => T("Shop")}
                >
                    Continue shopping
                </button>

            </section>

        );

    }


    /* ========================================
       CART INTERFACE
    ======================================== */

    return (

        <section className="cart-page">

            {/* CART HEADER */}

            <div className="cart-heading">

                <div>

                    <h2>Your cart</h2>

                    <p>
                        Review your products before ordering.
                    </p>

                </div>

                <span className="cart-item-count">

                    {entries.length}
                    {" "}
                    {entries.length === 1
                        ? "product"
                        : "products"}

                </span>

            </div>


            <div className="cart-layout">

                {/* CART PRODUCTS */}

                <div className="cart-products">

                    {entries.map(({ p, quantity }) => {

                        const step = p.unit === "kg"
                            ? 0.25
                            : 1;

                        const stock = Number(p.stock);

                        const maximum = Math.floor(
                            stock / step
                        ) * step;

                        const amount =
                            quantity * Number(p.price);

                        return (

                            <article
                                className="cart-product"
                                key={p._id}
                            >

                                {/* PRODUCT IMAGE */}

                                <div className="cart-product-image">

                                    {p.image ? (

                                        <img
                                            src={p.image}
                                            alt={p.name}
                                            loading="lazy"
                                        />

                                    ) : (

                                        <span>🥩</span>

                                    )}

                                </div>


                                {/* PRODUCT INFORMATION */}

                                <div className="cart-product-info">

                                    <small className="cart-category">
                                        {p.category}
                                    </small>

                                    <h3>{p.name}</h3>

                                    <span className="cart-unit-price">

                                        {money(p.price)}
                                        {" / "}
                                        {p.unit}

                                    </span>

                                    <small className="cart-stock">

                                        {stock} {p.unit} available

                                    </small>


                                    {/* QUANTITY CONTROL */}

                                    <div className="cart-quantity">

                                        <button
                                            type="button"
                                            aria-label={`Decrease ${p.name} quantity`}
                                            disabled={quantity <= step}
                                            onClick={() =>
                                                updateQuantity(
                                                    p,
                                                    quantity - step
                                                )
                                            }
                                        >
                                            −
                                        </button>

                                        <input
                                            aria-label={`${p.name} quantity`}
                                            type="number"
                                            min={step}
                                            max={maximum}
                                            step={step}
                                            value={quantity}
                                            onChange={event => {

                                                if (event.target.value === "") {
                                                    return;
                                                }

                                                updateQuantity(
                                                    p,
                                                    event.target.value
                                                );

                                            }}
                                        />

                                        <button
                                            type="button"
                                            aria-label={`Increase ${p.name} quantity`}
                                            disabled={
                                                quantity + step > maximum
                                            }
                                            onClick={() =>
                                                updateQuantity(
                                                    p,
                                                    quantity + step
                                                )
                                            }
                                        >
                                            +
                                        </button>

                                        <span>{p.unit}</span>

                                    </div>

                                    {quantity > stock && (

                                        <small className="cart-stock-warning">
                                            Quantity exceeds available stock.
                                        </small>

                                    )}

                                </div>


                                {/* PRICE AND REMOVE */}

                                <div className="cart-product-actions">

                                    <strong className="cart-product-total">

                                        {money(amount)}

                                    </strong>

                                    <button
                                        type="button"
                                        className="cart-remove"
                                        onClick={() =>
                                            removeProduct(p._id)
                                        }
                                    >
                                        Remove
                                    </button>

                                </div>

                            </article>

                        );

                    })}


                    {/* CONTINUE SHOPPING */}

                    <button
                        type="button"
                        className="continue-shopping"
                        onClick={() => T("Shop")}
                    >
                        ← Continue shopping
                    </button>

                </div>


                {/* ORDER SUMMARY */}

                <div className="cart-summary">

                    <h3>Order summary</h3>

                    <div className="summary-row">

                        <span>Subtotal</span>

                        <strong>{money(total)}</strong>

                    </div>

                    <div className="summary-row">

                        <span>Delivery fee</span>

                        <span>Free</span>

                    </div>

                    <div className="summary-total">

                        <span>Total amount</span>

                        <strong>{money(total)}</strong>

                    </div>


                    {/* DELIVERY SCHEDULE */}

                    <div className="cart-delivery-info">

                        <strong>Sunday delivery</strong>

                        <p>
                            Delivery time depends on
                            your selected location.
                        </p>

                        {schedules
                            ?.filter(schedule =>
                                schedule.available !== false
                            )
                            .map(schedule => (

                                <div
                                    className="cart-schedule"
                                    key={schedule._id || schedule.name}
                                >

                                    <strong>
                                        {schedule.name}
                                    </strong>

                                    <span>
                                        {schedule.start}
                                        {" – "}
                                        {schedule.end}
                                    </span>

                                </div>

                            ))}

                    </div>


                    {/* CHECKOUT */}

                    {entries.some(({ p, quantity }) =>
                        quantity > Number(p.stock) ||
                        p.available === false
                    ) ? (

                        <p className="cart-stock-warning">
                            Please update unavailable quantities
                            before checking out.
                        </p>

                    ) : (

                        <div className="cart-checkout">

                            <Checkout
                                {...{
                                    user,
                                    T,
                                    run,
                                    entries,
                                    C,
                                    refresh,
                                    schedules
                                }}
                            />

                        </div>

                    )}

                </div>

            </div>

        </section>

    );

}