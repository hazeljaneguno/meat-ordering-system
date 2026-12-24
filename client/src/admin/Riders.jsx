
import React, {
    useEffect,
    useState,
    useRef
} from "react";

import { api } from "../services/api";

import "../styles/riders.css";


/* ========================================
   DEFAULT RIDER FORM
======================================== */

const initialForm = {
    name: "",
    email: "",
    password: ""
};

const emailPattern =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


/* ========================================
   NORMALIZE RIDER ID
======================================== */

function getRiderId(rider) {

    if (!rider) return "";

    return String(
        typeof rider === "object"
            ? rider._id || rider.id || ""
            : rider
    );

}


/* ========================================
   RIDER ASSIGNMENT PERMISSION
======================================== */

export function canAssignRider(order) {

    const assignedId =
        getRiderId(order.assignedRider);

    const openStatuses = [

        "Pending",
        "Confirmed",
        "Preparing",
        "Out for delivery",
        "On the way to your house"

    ];

    return (

        openStatuses.includes(order.status) ||

        (
            order.status === "Arrived" &&
            !assignedId
        )

    );

}


/* ========================================
   ADMIN RIDER MANAGEMENT
======================================== */

export default function Riders() {

    const [rows, setRows] = useState([]);

    const [form, setForm] = useState({
        ...initialForm
    });

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");

    const [busy, setBusy] = useState(false);

    const [loading, setLoading] = useState(true);

    const [showPassword, setShowPassword] =
        useState(false);

    const [search, setSearch] = useState("");

    const [filter, setFilter] = useState("all");

    const submitting = useRef(false);


    /* =====================================
       LOAD DELIVERY RIDERS
    ===================================== */

    async function load() {

        const result = await api(
            "/admin/riders"
        );

        setRows(
            Array.isArray(result)
                ? result
                : []
        );

    }


    useEffect(() => {

        load()

            .catch(error => {

                setError(error.message);

            })

            .finally(() => {

                setLoading(false);

            });

    }, []);


    /* =====================================
       UPDATE FORM
    ===================================== */

    function updateForm(field, value) {

        setForm(previous => ({

            ...previous,

            [field]: value

        }));

    }


    /* =====================================
       CREATE RIDER ACCOUNT
    ===================================== */

    async function createRider(event) {

        event.preventDefault();

        if (submitting.current) return;

        setError("");

        setSuccess("");

        const name = form.name.trim();

        const email = form.email
            .trim()
            .toLowerCase();

        const password = form.password;


        /* VALIDATE NAME */

        if (!name || name.length > 120) {

            setError(
                "Enter a valid full name."
            );

            return;

        }


        /* VALIDATE EMAIL */

        if (

            email.length > 254 ||

            !emailPattern.test(email)

        ) {

            setError(
                "Enter a valid email address."
            );

            return;

        }


        /* VALIDATE PASSWORD */

        if (

            password.length < 12 ||

            new TextEncoder()
                .encode(password).length > 72

        ) {

            setError(

                "Password must contain at least 12 characters and no more than 72 bytes."

            );

            return;

        }


        submitting.current = true;

        setBusy(true);

        try {

            await api(

                "/admin/riders",

                "POST",

                {
                    name,
                    email,
                    password
                }

            );


            /* RESET FORM */

            setForm({
                ...initialForm
            });

            setShowPassword(false);

            setSuccess(

                "Delivery rider account created successfully."

            );

            try {

                await load();

            } catch {

                setError(

                    "Account created, but the rider list could not be refreshed."

                );

            }

        } catch (error) {

            setError(

                error.message ||

                "Unable to create rider account."

            );

        } finally {

            submitting.current = false;

            setBusy(false);

        }

    }


    /* =====================================
       ENABLE OR DISABLE RIDER
    ===================================== */

    async function toggleRider(rider) {

        if (submitting.current) return;

        const disabled =
            !rider.riderDisabled;

        const confirmed = window.confirm(

            disabled

                ? `Disable ${rider.name}'s rider account?`

                : `Enable ${rider.name}'s rider account?`

        );

        if (!confirmed) return;

        submitting.current = true;

        setBusy(true);

        setError("");

        setSuccess("");

        try {

            await api(

                `/admin/riders/${rider._id}`,

                "PATCH",

                {
                    disabled
                }

            );


            /* UPDATE LOCAL RIDER STATUS */

            setRows(previous =>

                previous.map(item =>

                    item._id === rider._id

                        ? {

                            ...item,

                            riderDisabled: disabled

                        }

                        : item

                )

            );

            setSuccess(

                disabled

                    ? "Rider account disabled."

                    : "Rider account enabled."

            );

            try {

                await load();

            } catch {

                setError(

                    "Account updated, but the rider list could not be refreshed."

                );

            }

        } catch (error) {

            setError(

                error.message ||

                "Unable to update rider account."

            );

        } finally {

            submitting.current = false;

            setBusy(false);

        }

    }


    /* =====================================
       RIDER STATISTICS
    ===================================== */

    const activeCount = rows.filter(

        rider => !rider.riderDisabled

    ).length;

    const disabledCount = rows.filter(

        rider => rider.riderDisabled

    ).length;


    /* =====================================
       SEARCH AND FILTER RIDERS
    ===================================== */

    const filteredRows = rows.filter(rider => {

        const keyword = search
            .trim()
            .toLowerCase();

        const matchesSearch =

            String(rider.name || "")
                .toLowerCase()
                .includes(keyword) ||

            String(rider.email || "")
                .toLowerCase()
                .includes(keyword);

        const matchesFilter =

            filter === "all" ||

            (
                filter === "active" &&
                !rider.riderDisabled
            ) ||

            (
                filter === "disabled" &&
                rider.riderDisabled
            );

        return matchesSearch && matchesFilter;

    });


    /* =====================================
       RIDER MANAGEMENT INTERFACE
    ===================================== */

    return (

        <section className="rider-page">


            {/* PAGE HEADER */}

            <div className="rider-heading">

                <h2>Delivery riders</h2>

                <p>

                    Create and manage accounts
                    for your delivery staff.

                </p>

            </div>


            {/* RIDER STATISTICS */}

            <div className="rider-stats">

                <article className="rider-stat">

                    <span>Total riders</span>

                    <strong>{rows.length}</strong>

                </article>

                <article className="rider-stat">

                    <span>Active riders</span>

                    <strong>{activeCount}</strong>

                </article>

                <article className="rider-stat">

                    <span>Disabled riders</span>

                    <strong>{disabledCount}</strong>

                </article>

            </div>


            {/* ERROR MESSAGE */}

            {error && (

                <p
                    className="rider-error"
                    role="alert"
                >

                    {error}

                </p>

            )}


            {/* SUCCESS MESSAGE */}

            {success && (

                <p
                    className="rider-success"
                    role="status"
                >

                    {success}

                </p>

            )}


            <div className="rider-management-grid">


                {/* =================================
                   CREATE RIDER ACCOUNT FORM
                ================================= */}

                <form

                    className="rider-card rider-create-form"

                    onSubmit={createRider}

                >

                    <h3>Add delivery rider</h3>

                    <p>

                        The rider will use these credentials
                        to sign in to their delivery dashboard.

                    </p>


                    {/* FULL NAME */}

                    <label htmlFor="rider-name">

                        Full name

                        <input

                            id="rider-name"

                            type="text"

                            placeholder="Enter rider's full name"

                            autoComplete="off"

                            maxLength={120}

                            value={form.name}

                            disabled={busy}

                            onChange={event =>

                                updateForm(
                                    "name",
                                    event.target.value
                                )

                            }

                            required

                        />

                    </label>


                    {/* EMAIL ADDRESS */}

                    <label htmlFor="rider-email">

                        Email address

                        <input

                            id="rider-email"

                            type="email"

                            placeholder="Enter rider's email"

                            autoComplete="off"

                            autoCapitalize="none"

                            spellCheck={false}

                            maxLength={254}

                            value={form.email}

                            disabled={busy}

                            onChange={event =>

                                updateForm(
                                    "email",
                                    event.target.value
                                )

                            }

                            required

                        />

                    </label>


                    {/* PASSWORD */}

                    <label htmlFor="rider-password">

                        Password

                    </label>

                    <div className="rider-password-field">

                        <input

                            id="rider-password"

                            type={
                                showPassword
                                    ? "text"
                                    : "password"
                            }

                            placeholder="Minimum 12 characters"

                            autoComplete="new-password"

                            minLength={12}

                            value={form.password}

                            disabled={busy}

                            onChange={event =>

                                updateForm(
                                    "password",
                                    event.target.value
                                )

                            }

                            required

                        />

                        <button

                            type="button"

                            className="rider-password-toggle"

                            aria-pressed={showPassword}

                            onClick={() =>

                                setShowPassword(
                                    previous => !previous
                                )

                            }

                        >

                            {showPassword
                                ? "Hide"
                                : "Show"}

                        </button>

                    </div>


                    {/* ACCOUNT ROLE */}

                    <div className="rider-role">

                        <small>Account role</small>

                        <strong>Delivery rider</strong>

                    </div>


                    {/* CREATE ACCOUNT BUTTON */}

                    <button

                        type="submit"

                        className="rider-primary-button"

                        disabled={busy}

                    >

                        {busy

                            ? "Please wait..."

                            : "Create rider account"

                        }

                    </button>

                </form>


                {/* =================================
                   REGISTERED RIDER LIST
                ================================= */}

                <section className="rider-list">

                    <h3>Registered riders</h3>


                    {/* SEARCH AND FILTER */}

                    <div className="rider-filters">

                        <input

                            type="search"

                            placeholder="Search riders..."

                            aria-label="Search riders"

                            value={search}

                            onChange={event =>

                                setSearch(
                                    event.target.value
                                )

                            }

                        />

                        <select

                            value={filter}

                            aria-label="Filter riders"

                            onChange={event =>

                                setFilter(
                                    event.target.value
                                )

                            }

                        >

                            <option value="all">
                                All riders
                            </option>

                            <option value="active">
                                Active
                            </option>

                            <option value="disabled">
                                Disabled
                            </option>

                        </select>

                    </div>


                    {/* LOADING STATE */}

                    {loading ? (

                        <div className="rider-empty">

                            Loading delivery riders...

                        </div>

                    ) : filteredRows.length === 0 ? (

                        <div className="rider-empty">

                            No delivery riders found.

                        </div>

                    ) : (

                        filteredRows.map(rider => (

                            <article

                                className="rider-card rider-account"

                                key={rider._id}

                            >

                                {/* RIDER AVATAR */}

                                <div className="rider-avatar">

                                    {String(rider.name || "R")
                                        .charAt(0)
                                        .toUpperCase()}

                                </div>


                                {/* RIDER INFORMATION */}

                                <div className="rider-account-info">

                                    <strong>

                                        {rider.name}

                                    </strong>

                                    <small>

                                        {rider.email}

                                    </small>

                                    <span

                                        className={`rider-status ${
                                            rider.riderDisabled
                                                ? "disabled"
                                                : "active"
                                        }`}

                                    >

                                        {rider.riderDisabled

                                            ? "Disabled"

                                            : "Active"

                                        }

                                    </span>

                                </div>


                                {/* ACCOUNT STATUS BUTTON */}

                                <button

                                    type="button"

                                    className={

                                        rider.riderDisabled

                                            ? "rider-enable-button"

                                            : "rider-disable-button"

                                    }

                                    disabled={busy}

                                    onClick={() =>

                                        toggleRider(rider)

                                    }

                                >

                                    {rider.riderDisabled

                                        ? "Enable"

                                        : "Disable"

                                    }

                                </button>

                            </article>

                        ))

                    )}

                </section>

            </div>

        </section>

    );

}


/* ========================================
   ASSIGN DELIVERY RIDER TO ORDER
======================================== */

export function RiderAssignment({

    order,

    refresh

}) {


    /* =====================================
       CURRENT ASSIGNMENT
    ===================================== */

    const assignedId =
        getRiderId(order.assignedRider);


    /* =====================================
       ASSIGNMENT STATES
    ===================================== */

    const [rows, setRows] = useState([]);

    const [id, setId] = useState(assignedId);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");

    const [busy, setBusy] = useState(false);

    const [loading, setLoading] = useState(true);

    const [loadFailed, setLoadFailed] =
        useState(false);

    const submitting = useRef(false);


    /* =====================================
       ASSIGNMENT PROTECTION
    ===================================== */

    const locked = !canAssignRider(order);

    const arrived = order.status === "Arrived";


    /* =====================================
       LOAD AVAILABLE RIDERS
    ===================================== */

    useEffect(() => {

        let cancelled = false;

        api("/admin/riders")

            .then(result => {

                if (!cancelled) {

                    setRows(

                        Array.isArray(result)

                            ? result

                            : []

                    );

                    setLoadFailed(false);

                }

            })

            .catch(error => {

                if (!cancelled) {

                    setError(error.message);

                    setLoadFailed(true);

                }

            })

            .finally(() => {

                if (!cancelled) {

                    setLoading(false);

                }

            });

        return () => {

            cancelled = true;

        };

    }, []);


    /* =====================================
       SYNCHRONIZE CURRENT ASSIGNMENT
    ===================================== */

    useEffect(() => {

        setId(assignedId);

    }, [assignedId, order._id]);


    /* =====================================
       FIND CURRENT RIDER
    ===================================== */

    const assignedRider = rows.find(

        rider => getRiderId(rider) === assignedId

    );

    const selectedRider = rows.find(

        rider => getRiderId(rider) === id

    );

    const activeRiders = rows.filter(

        rider => !rider.riderDisabled

    );


    /* =====================================
       VALIDATE SELECTED RIDER
    ===================================== */

    const invalidSelection =

        Boolean(id) &&

        (

            !selectedRider ||

            selectedRider.riderDisabled

        );


    /* =====================================
       SAVE BUTTON STATE
    ===================================== */

    const cannotSave =

        busy ||

        loading ||

        loadFailed ||

        locked ||

        id === assignedId ||

        invalidSelection ||

        (arrived && !id);


    /* =====================================
       SAVE RIDER ASSIGNMENT
    ===================================== */

    async function saveAssignment() {

        if (

            submitting.current ||

            cannotSave

        ) return;


        /* CONFIRM ASSIGNMENT CHANGE */

        if (assignedId && id !== assignedId) {

            const confirmed = window.confirm(

                id

                    ? "Change the assigned delivery rider? Previous GPS tracking and rider acceptance will be reset."

                    : "Remove the assigned delivery rider?"

            );

            if (!confirmed) return;

        }


        submitting.current = true;

        setBusy(true);

        setError("");

        setSuccess("");

        try {

            await api(

                `/admin/orders/${order._id}/rider`,

                "PATCH",

                {

                    riderId: id || null

                }

            );

            setSuccess(

                id

                    ? assignedId

                        ? "Delivery rider changed successfully."

                        : "Delivery rider assigned successfully."

                    : "Delivery rider unassigned."

            );


            /* REFRESH ADMIN ORDERS */

            try {

                await refresh?.();

            } catch {

                setError(

                    "Assignment saved, but the order list could not be refreshed."

                );

            }

        } catch (error) {

            setError(

                error.message ||

                "Unable to save rider assignment."

            );

        } finally {

            submitting.current = false;

            setBusy(false);

        }

    }


    /* =====================================
       ASSIGNMENT BUTTON LABEL
    ===================================== */

    const buttonLabel =

        busy

            ? "Saving..."

            : locked

                ? "Assignment finalized"

                : loading

                    ? "Loading riders..."

                    : id === assignedId && assignedId

                        ? "Rider already assigned"

                        : assignedId && !id

                            ? "Remove rider"

                            : assignedId

                                ? "Change rider"

                                : "Assign rider";


    /* =====================================
       ASSIGNMENT INTERFACE
    ===================================== */

    return (

        <div className="rider-assignment">

            <h4>Delivery rider</h4>


            {/* CURRENT ASSIGNED RIDER */}

            {assignedId ? (

                <div className="rider-assigned-info">

                    <small>

                        Current assigned rider

                    </small>

                    <strong>

                        {assignedRider?.name ||

                            order.assignedRider?.name ||

                            order.assignedRiderName ||

                            "Assigned rider"}

                    </strong>

                    <small>

                        {order.acceptedAt

                            ? "✓ Accepted by rider"

                            : "Waiting for rider acceptance"

                        }

                    </small>

                    {assignedRider?.riderDisabled && (

                        <small className="rider-error">

                            This rider account is disabled.

                        </small>

                    )}

                </div>

            ) : (

                <div className="rider-assigned-info">

                    <strong>Unassigned</strong>

                    <small>

                        No delivery rider assigned yet.

                    </small>

                </div>

            )}


            {/* =================================
               ASSIGNMENT LOCK MESSAGE
            ================================= */}

            {locked ? (

                <small className="rider-lock-message">

                    {assignedId

                        ? "Delivery rider assignment finalized."

                        : "This order is closed. No rider was assigned."

                    }

                </small>

            ) : (

                <>


                    {/* LATE ASSIGNMENT NOTICE */}

                    {arrived && !assignedId && (

                        <small>

                            You can assign a missing rider
                            to this order. The assignment
                            will be finalized after saving.

                        </small>

                    )}


                    {/* RIDER SELECTION */}

                    <label>

                        {assignedId

                            ? "Change delivery rider"

                            : "Assign delivery rider"

                        }

                        <select

                            value={id}

                            disabled={

                                loading ||

                                busy ||

                                loadFailed

                            }

                            onChange={event => {

                                setId(
                                    event.target.value
                                );

                                setSuccess("");

                                setError("");

                            }}

                        >

                            <option

                                value=""

                                disabled={arrived}

                            >

                                {loading

                                    ? "Loading riders..."

                                    : arrived

                                        ? "Select delivery rider"

                                        : "Unassigned"

                                }

                            </option>


                            {/* CURRENT RIDER FALLBACK */}

                            {assignedId && !assignedRider && (

                                <option value={assignedId}>

                                    {order.assignedRider?.name ||

                                        "Current assigned rider"}

                                </option>

                            )}


                            {/* AVAILABLE RIDERS */}

                            {rows.map(rider => (

                                <option

                                    key={rider._id}

                                    value={getRiderId(rider)}

                                    disabled={rider.riderDisabled}

                                >

                                    {rider.name}

                                    {rider.riderDisabled

                                        ? " (Disabled)"

                                        : ""

                                    }

                                </option>

                            ))}

                        </select>

                    </label>


                    {/* NO ACTIVE RIDERS */}

                    {!loading &&
                        !loadFailed &&
                        activeRiders.length === 0 && (

                        <small className="rider-error">

                            No active delivery riders available.
                            Create or enable a rider first.

                        </small>

                    )}


                    {/* SAVE ASSIGNMENT BUTTON */}

                    <button

                        type="button"

                        className="rider-primary-button"

                        disabled={cannotSave}

                        onClick={saveAssignment}

                    >

                        {buttonLabel}

                    </button>

                </>

            )}


            {/* ERROR MESSAGE */}

            {error && (

                <small

                    className="rider-error"

                    role="alert"

                >

                    {error}

                </small>

            )}


            {/* SUCCESS MESSAGE */}

            {success && (

                <small

                    className="rider-success"

                    role="status"

                >

                    {success}

                </small>

            )}

        </div>

    );

}
