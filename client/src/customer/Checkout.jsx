import React, { useState } from "react";

import { api } from "../services/api";

import { money } from "../utils/constants";

import "../styles/checkout.css";


/* ========================================
   DELIVERY DATE
======================================== */

function getNextSunday() {

    const now = new Date();

    const local = new Date(
        now.getTime() + 8 * 60 * 60 * 1000
    );

    const days = (7 - local.getUTCDay()) % 7 || 7;

    local.setUTCDate(
        local.getUTCDate() + days
    );

    return local.toLocaleDateString("en-PH", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC"
    });

}


/* ========================================
   FORMAT DELIVERY TIME
======================================== */

function formatTime(value) {

    if (!value) return "";

    const [hour, minute] = value
        .split(":")
        .map(Number);

    if (!Number.isFinite(hour) ||
        !Number.isFinite(minute)) {
        return value;
    }

    const period = hour >= 12 ? "PM" : "AM";

    return `${hour % 12 || 12}:${String(minute)
        .padStart(2, "0")} ${period}`;

}


/* ========================================
   CHECKOUT COMPONENT
======================================== */

export default function Checkout({

    user,
    T,
    run,
    entries = [],
    C,
    refresh,
    schedules = []

}) {

    /* ====================================
       CHECKOUT STATE
    ==================================== */

    const [phone, setPhone] = useState("");

    const [address, setAddress] = useState("");

    const [scheduleId, setScheduleId] = useState("");

    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");


    /* ====================================
       AVAILABLE DELIVERY LOCATIONS
    ==================================== */

    const availableSchedules = schedules.filter(
        schedule => schedule.available !== false
    );

    const selectedSchedule = availableSchedules.find(
        schedule => schedule._id === scheduleId
    );


    /* ====================================
       ORDER TOTAL
    ==================================== */

    const total = entries.reduce(

        (sum, item) =>

            sum + Number(item.p.price) *
            Number(item.quantity),

        0

    );


    /* ====================================
       PLACE ORDER
    ==================================== */

    async function handleSubmit(event) {

        event.preventDefault();

        if (submitting) return;

        setError("");


        // Validate customer account

        if (!user) {

            T("Login");

            return;

        }


        // Validate shopping cart

        if (!entries.length) {

            setError("Your cart is empty.");

            return;

        }


        // Validate contact number

        const contact = phone.replace(/[\s-]/g, "");

        if (!/^(09\d{9}|\+639\d{9})$/.test(contact)) {

            setError(
                "Please enter a valid Philippine mobile number."
            );

            return;

        }


        // Validate delivery address

        if (!address.trim()) {

            setError(
                "Please enter your complete delivery address."
            );

            return;

        }


        // Validate delivery location

        if (!selectedSchedule) {

            setError(
                "Please select an available delivery location."
            );

            return;

        }


        // Validate product availability

        const invalidProduct = entries.some(
            ({ p, quantity }) =>

                p.available === false ||

                !Number.isFinite(Number(quantity)) ||

                Number(quantity) <= 0 ||

                Number(quantity) > Number(p.stock)
        );

        if (invalidProduct) {

            setError(
                "Some products are unavailable. Please update your cart."
            );

            return;

        }


        // Confirm order

        const confirmed = window.confirm(

            `Place your order for ${money(total)}?\n\n` +

            `Delivery: ${getNextSunday()}\n` +

            `Location: ${selectedSchedule.name}\n` +

            `Time: ${formatTime(selectedSchedule.start)} – ` +

            `${formatTime(selectedSchedule.end)}`

        );

        if (!confirmed) return;


        setSubmitting(true);

        try {

            await run(async () => {

                await api(

                    "/orders",

                    "POST",

                    {
                        phone: contact,

                        address: address.trim(),

                        schedule: selectedSchedule._id,

                        items: entries.map(item => ({

                            product: item.p._id,

                            quantity: Number(item.quantity)

                        }))
                    }

                );


                // Clear cart after successful order

                C({});

                setPhone("");

                setAddress("");

                setScheduleId("");


                // Open order tracking

                T("My orders");

                await refresh();

            });

        } finally {

            setSubmitting(false);

        }

    }


    /* ====================================
       REQUIRE CUSTOMER LOGIN
    ==================================== */

    if (!user) {

        return (

            <div className="checkout-signin">

                <h3>Ready to order?</h3>

                <p>
                    Sign in to complete your order
                    and receive delivery notifications.
                </p>

                <button
                    type="button"
                    onClick={() => T("Login")}
                >
                    Sign in to order
                </button>

            </div>

        );

    }


    /* ====================================
       CHECKOUT INTERFACE
    ==================================== */

    return (

        <form
            className="checkout-form"
            onSubmit={handleSubmit}
        >

            <div className="checkout-heading">

                <h3>Delivery details</h3>

                <p>
                    Enter the address where you want
                    your order delivered.
                </p>

            </div>


            {/* VALIDATION MESSAGE */}

            {error && (

                <div
                    className="checkout-error"
                    role="alert"
                >
                    {error}
                </div>

            )}


            {/* CUSTOMER NAME */}

            <div className="checkout-field">

                <label>Customer name</label>

                <div className="checkout-customer">

                    {user.name || "Customer"}

                </div>

            </div>


            {/* CONTACT NUMBER */}

            <div className="checkout-field">

                <label htmlFor="checkout-phone">
                    Contact number
                </label>

                <input
                    id="checkout-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="09XXXXXXXXX"
                    value={phone}
                    onChange={event =>
                        setPhone(event.target.value)
                    }
                    required
                />

                <small>
                    We may contact you during delivery.
                </small>

            </div>


            {/* DELIVERY LOCATION */}

            <div className="checkout-field">

                <label htmlFor="checkout-schedule">
                    Delivery location
                </label>

                <select
                    id="checkout-schedule"
                    name="schedule"
                    value={scheduleId}
                    onChange={event =>
                        setScheduleId(event.target.value)
                    }
                    required
                >

                    <option value="">
                        Select delivery area
                    </option>

                    {availableSchedules.map(schedule => (

                        <option
                            key={schedule._id}
                            value={schedule._id}
                        >

                            {schedule.name}

                        </option>

                    ))}

                </select>

                {!availableSchedules.length && (

                    <small className="checkout-error-text">
                        No delivery locations are currently available.
                    </small>

                )}

            </div>


            {/* HOUSE ADDRESS */}

            <div className="checkout-field">

                <label htmlFor="checkout-address">
                    Complete house address
                </label>

                <textarea
                    id="checkout-address"
                    name="address"
                    autoComplete="street-address"
                    placeholder="House number, street, purok and nearby landmark"
                    rows={4}
                    value={address}
                    onChange={event =>
                        setAddress(event.target.value)
                    }
                    required
                />

                <small>
                    Please include a landmark so we
                    can easily locate your house.
                </small>

            </div>


            {/* DELIVERY SCHEDULE */}

            {selectedSchedule && (

                <div className="checkout-schedule">

                    <h4>Scheduled delivery</h4>

                    <div className="checkout-schedule-row">

                        <span>Location</span>

                        <strong>
                            {selectedSchedule.name}
                        </strong>

                    </div>

                    <div className="checkout-schedule-row">

                        <span>Delivery date</span>

                        <strong>
                            {getNextSunday()}
                        </strong>

                    </div>

                    <div className="checkout-schedule-row">

                        <span>Delivery time</span>

                        <strong>

                            {formatTime(selectedSchedule.start)}

                            {" – "}

                            {formatTime(selectedSchedule.end)}

                        </strong>

                    </div>

                    <p>
                        We will notify you when your
                        order is on the way to your house.
                    </p>

                </div>

            )}


            {/* PAYMENT METHOD */}

            <div className="checkout-field">

                <label>Payment method</label>

                <div className="checkout-payment">

                    <div className="payment-icon">
                        ₱
                    </div>

                    <div>

                        <strong>Cash on delivery</strong>

                        <small>
                            Pay when your order arrives.
                        </small>

                    </div>

                    <span className="payment-selected">
                        ✓
                    </span>

                </div>

            </div>


            {/* TOTAL PAYMENT */}

            <div className="checkout-total">

                <span>Total payment</span>

                <strong>{money(total)}</strong>

            </div>


            {/* PLACE ORDER */}

            <button
                type="submit"
                className="checkout-submit"
                disabled={
                    submitting ||
                    !entries.length ||
                    !selectedSchedule ||
                    !phone.trim() ||
                    !address.trim()
                }
            >

                {submitting
                    ? "Placing your order..."
                    : "Place order"}

            </button>


            {/* DELIVERY POLICY */}

            <p className="checkout-policy">

                Orders are delivered every Sunday.
                Orders placed on Sunday will be
                scheduled for the following week.

            </p>

        </form>

    );

}