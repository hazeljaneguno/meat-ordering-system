import React, { useState } from "react";

import { api } from "../services/api";

import "../styles/schedules.css";


/* ========================================
   DEFAULT SCHEDULE
======================================== */

const defaultSchedule = {

    name: "",

    start: "08:00",

    end: "09:00",

    available: true

};


/* ========================================
   FORMAT DELIVERY TIME
======================================== */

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

    const period = hour >= 12 ? "PM" : "AM";

    return `${hour % 12 || 12}:${String(minute)
        .padStart(2, "0")} ${period}`;

}


/* ========================================
   SCHEDULES COMPONENT
======================================== */

export default function Schedules({

    tab,
    schedules = [],
    sched,
    H,
    admin,
    run,
    refresh

}) {

    /* ====================================
       COMPONENT STATE
    ==================================== */

    const [filter, setFilter] = useState("Available");

    const [formOpen, setFormOpen] = useState(false);

    const [saving, setSaving] = useState(false);

    const [updating, setUpdating] = useState(null);

    const [error, setError] = useState("");


    /* ====================================
       SCHEDULE COUNTS
    ==================================== */

    const availableCount = schedules.filter(
        schedule => schedule.available !== false
    ).length;

    const removedCount = schedules.filter(
        schedule => schedule.available === false
    ).length;


    /* ====================================
       FILTER AND SORT SCHEDULES
    ==================================== */

    const visibleSchedules = schedules

        .filter(schedule =>

            filter === "Available"

                ? schedule.available !== false

                : schedule.available === false

        )

        .sort((a, b) =>
            String(a.start).localeCompare(String(b.start))
        );


    /* ====================================
       OPEN ADD SCHEDULE FORM
    ==================================== */

    function openAddForm() {

        H({ ...defaultSchedule });

        setError("");

        setFormOpen(true);

    }


    /* ====================================
       OPEN EDIT SCHEDULE FORM
    ==================================== */

    function openEditForm(schedule) {

        H({ ...schedule });

        setError("");

        setFormOpen(true);

    }


    /* ====================================
       CLOSE FORM
    ==================================== */

    function closeForm() {

        if (saving) return;

        H({ ...defaultSchedule });

        setError("");

        setFormOpen(false);

    }


    /* ====================================
       UPDATE FORM FIELD
    ==================================== */

    function updateField(field, value) {

        H(previous => ({

            ...previous,

            [field]: value

        }));

    }


    /* ====================================
       SAVE DELIVERY SCHEDULE
    ==================================== */

    async function saveSchedule(event) {

        event.preventDefault();

        if (saving) return;

        setError("");

        const name = String(sched.name || "")
            .trim()
            .toUpperCase();


        // Validate location

        if (!name) {

            setError("Please enter a delivery location.");

            return;

        }


        // Validate delivery time

        const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

        if (
            !timePattern.test(sched.start) ||
            !timePattern.test(sched.end)
        ) {

            setError("Please enter a valid delivery time.");

            return;

        }


        // End time must be after start time

        if (sched.start >= sched.end) {

            setError(
                "The end time must be later than the start time."
            );

            return;

        }


        // Prevent duplicate delivery locations

        const duplicate = schedules.some(schedule =>

            schedule._id !== sched._id &&

            String(schedule.name)
                .trim()
                .toUpperCase() === name

        );

        if (duplicate) {

            setError(
                "This delivery location already exists. Edit or restore the existing location."
            );

            return;

        }


        const body = {

            name,

            start: sched.start,

            end: sched.end,

            available: sched.available !== false

        };


        setSaving(true);

        try {

            await run(async () => {

                await api(

                    sched._id

                        ? `/admin/schedules/${sched._id}`

                        : "/admin/schedules",

                    sched._id ? "PATCH" : "POST",

                    body

                );

                setFilter(
                    body.available ? "Available" : "Removed"
                );

                H({ ...defaultSchedule });

                setFormOpen(false);

                await refresh();

            });

        } finally {

            setSaving(false);

        }

    }


    /* ====================================
       REMOVE OR RESTORE LOCATION
    ==================================== */

    async function toggleAvailability(schedule) {

        if (updating) return;

        const available = schedule.available !== false;

        const message = available

            ? `Remove ${schedule.name} from available delivery locations?`

            : `Restore delivery to ${schedule.name}?`;


        if (!window.confirm(message)) return;


        setUpdating(schedule._id);

        try {

            await run(async () => {

                await api(

                    `/admin/schedules/${schedule._id}`,

                    "PATCH",

                    {
                        available: !available
                    }

                );

                await refresh();

            });

        } finally {

            setUpdating(null);

        }

    }


    /* ====================================
       CHECK ADMIN ACCESS
    ==================================== */

    if (!admin || tab !== "Schedules") {

        return null;

    }


    /* ====================================
       SCHEDULES INTERFACE
    ==================================== */

    return (

        <section className="schedules-page">

            {/* PAGE HEADER */}

            <div className="schedules-heading">

                <div>

                    <h1>Delivery schedules</h1>

                    <p>
                        Manage delivery locations and times.
                    </p>

                </div>

                <button
                    type="button"
                    className="add-schedule-button"
                    onClick={openAddForm}
                >
                    + Add location
                </button>

            </div>


            {/* WEEKLY DELIVERY INFORMATION */}

            <div className="weekly-delivery-banner">

                <div className="weekly-delivery-icon">
                    📅
                </div>

                <div>

                    <h3>Every Sunday</h3>

                    <p>
                        House-to-house delivery based on
                        the customer's selected location.
                    </p>

                    <small>
                        Philippine Standard Time
                    </small>

                </div>

            </div>


            {/* SCHEDULE TABS */}

            <div className="schedule-tabs">

                <button
                    type="button"
                    className={
                        filter === "Available"
                            ? "active"
                            : ""
                    }
                    onClick={() => setFilter("Available")}
                >

                    Available

                    <span>{availableCount}</span>

                </button>

                <button
                    type="button"
                    className={
                        filter === "Removed"
                            ? "active"
                            : ""
                    }
                    onClick={() => setFilter("Removed")}
                >

                    Removed

                    <span>{removedCount}</span>

                </button>

            </div>


            {/* REMOVED LOCATIONS INFORMATION */}

            {filter === "Removed" && (

                <div className="removed-schedule-info">

                    Removed locations are hidden from
                    customer checkout. Restore a location
                    whenever delivery becomes available again.

                </div>

            )}


            {/* DELIVERY SCHEDULE CARDS */}

            <div className="schedule-grid">

                {visibleSchedules.map(schedule => (

                    <article
                        className="schedule-card"
                        key={schedule._id}
                    >

                        {/* LOCATION HEADER */}

                        <div className="schedule-card-header">

                            <div className="schedule-location-icon">
                                📍
                            </div>

                            <span
                                className={
                                    `schedule-status ${
                                        schedule.available !== false
                                            ? "available"
                                            : "removed"
                                    }`
                                }
                            >

                                {schedule.available !== false

                                    ? "Available"

                                    : "Removed"}

                            </span>

                        </div>


                        {/* LOCATION NAME */}

                        <h2>{schedule.name}</h2>


                        {/* DELIVERY DAY */}

                        <div className="schedule-detail">

                            <span>Delivery day</span>

                            <strong>Every Sunday</strong>

                        </div>


                        {/* DELIVERY TIME */}

                        <div className="schedule-time">

                            <div>

                                <span>Start time</span>

                                <strong>

                                    {formatTime(schedule.start)}

                                </strong>

                            </div>

                            <span className="schedule-time-divider">
                                →
                            </span>

                            <div>

                                <span>End time</span>

                                <strong>

                                    {formatTime(schedule.end)}

                                </strong>

                            </div>

                        </div>


                        {/* DELIVERY TYPE */}

                        <div className="schedule-detail">

                            <span>Delivery type</span>

                            <strong>House-to-house</strong>

                        </div>


                        {/* SCHEDULE ACTIONS */}

                        <div className="schedule-actions">

                            <button
                                type="button"
                                className="edit-schedule-button"
                                disabled={updating !== null}
                                onClick={() =>
                                    openEditForm(schedule)
                                }
                            >
                                Edit
                            </button>

                            <button
                                type="button"
                                className={
                                    schedule.available !== false

                                        ? "remove-schedule-button"

                                        : "restore-schedule-button"
                                }
                                disabled={updating !== null}
                                onClick={() =>
                                    toggleAvailability(schedule)
                                }
                            >

                                {updating === schedule._id

                                    ? "Updating..."

                                    : schedule.available !== false

                                        ? "Remove"

                                        : "Restore"}

                            </button>

                        </div>

                    </article>

                ))}

            </div>


            {/* EMPTY STATE */}

            {!visibleSchedules.length && (

                <div className="schedules-empty">

                    <span>📍</span>

                    <h3>

                        {filter === "Removed"

                            ? "No removed locations"

                            : "No available delivery locations"}

                    </h3>

                    <p>

                        {filter === "Removed"

                            ? "Removed delivery locations will appear here."

                            : "Add a location to start accepting delivery orders."}

                    </p>

                    {filter === "Available" && (

                        <button
                            type="button"
                            onClick={openAddForm}
                        >
                            + Add location
                        </button>

                    )}

                </div>

            )}


            {/* ADD / EDIT SCHEDULE MODAL */}

            {formOpen && (

                <div
                    className="schedule-modal-overlay"
                    onClick={closeForm}
                >

                    <section
                        className="schedule-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="schedule-modal-title"
                        onClick={event =>
                            event.stopPropagation()
                        }
                    >

                        <div className="schedule-modal-heading">

                            <div>

                                <h2 id="schedule-modal-title">

                                    {sched._id

                                        ? "Edit delivery schedule"

                                        : "Add delivery location"}

                                </h2>

                                <p>
                                    Configure your Sunday delivery.
                                </p>

                            </div>

                            <button
                                type="button"
                                className="schedule-modal-close"
                                aria-label="Close schedule form"
                                disabled={saving}
                                onClick={closeForm}
                            >
                                ×
                            </button>

                        </div>


                        <form
                            className="schedule-form"
                            onSubmit={saveSchedule}
                        >

                            {error && (

                                <div
                                    className="schedule-form-error"
                                    role="alert"
                                >
                                    {error}
                                </div>

                            )}


                            {/* LOCATION */}

                            <label>

                                Delivery location

                                <input
                                    type="text"
                                    placeholder="e.g. FORMON"
                                    value={sched.name ?? ""}
                                    onChange={event =>
                                        updateField(
                                            "name",
                                            event.target.value
                                        )
                                    }
                                    required
                                />

                            </label>


                            {/* DELIVERY DAY */}

                            <label>

                                Delivery day

                                <div className="schedule-fixed-day">
                                    Every Sunday
                                </div>

                            </label>


                            {/* DELIVERY TIMES */}

                            <div className="schedule-form-row">

                                <label>

                                    Start time

                                    <input
                                        type="time"
                                        value={sched.start}
                                        onChange={event =>
                                            updateField(
                                                "start",
                                                event.target.value
                                            )
                                        }
                                        required
                                    />

                                </label>

                                <label>

                                    End time

                                    <input
                                        type="time"
                                        value={sched.end}
                                        onChange={event =>
                                            updateField(
                                                "end",
                                                event.target.value
                                            )
                                        }
                                        required
                                    />

                                </label>

                            </div>


                            {/* CUSTOMER SCHEDULE PREVIEW */}

                            <div className="schedule-preview">

                                <small>
                                    Customer schedule preview
                                </small>

                                <strong>

                                    {sched.name || "Delivery location"}

                                </strong>

                                <span>Every Sunday</span>

                                <b>

                                    {formatTime(sched.start)}

                                    {" – "}

                                    {formatTime(sched.end)}

                                </b>

                            </div>


                            {/* FORM ACTIONS */}

                            <div className="schedule-form-actions">

                                <button
                                    type="button"
                                    className="cancel-schedule-button"
                                    disabled={saving}
                                    onClick={closeForm}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="save-schedule-button"
                                    disabled={saving}
                                >

                                    {saving

                                        ? "Saving..."

                                        : sched._id

                                            ? "Save changes"

                                            : "Add location"}

                                </button>

                            </div>

                        </form>

                    </section>

                </div>

            )}

        </section>

    );

}