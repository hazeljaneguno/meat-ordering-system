
import React, {
    useEffect,
    useRef,
    useState
} from "react";

import { createPortal } from "react-dom";

import { api } from "../services/api";
import { stages, money } from "../utils/constants";

import Map from "./Map";
import LocationPicker from "./LocationPicker";

import "../styles/tracking.css";


/* =========================================
   DELIVERY STATUS
========================================= */

export const activeStatus = status => [

    "Out for delivery",
    "On the way to your house"

].includes(status);


/* =========================================
   VALIDATE MAP COORDINATES
========================================= */

export const valid = point =>

    Number.isFinite(point?.latitude) &&
    Number.isFinite(point?.longitude) &&
    Math.abs(point.latitude) <= 85 &&
    Math.abs(point.longitude) <= 180;


/* =========================================
   CHECK LOCATION PERMISSION
========================================= */

export const canAddPin = (order, admin) =>

    !valid(order.deliveryLocation) &&

    [

        "Pending",
        "Confirmed",
        "Preparing",

        ...(admin ? [

            "Out for delivery",
            "On the way to your house"

        ] : [])

    ].includes(order.status);


/* =========================================
   CALCULATE DISTANCE IN KILOMETERS
========================================= */

function distance(a, b) {

    if (!valid(a) || !valid(b)) {

        return null;

    }

    const radians = Math.PI / 180;

    const q =

        Math.sin(
            (b.latitude - a.latitude) *
            radians / 2
        ) ** 2 +

        Math.cos(a.latitude * radians) *

        Math.cos(b.latitude * radians) *

        Math.sin(
            (b.longitude - a.longitude) *
            radians / 2
        ) ** 2;

    return 12742 * Math.asin(
        Math.sqrt(Math.min(1, Math.max(0, q)))
    );

}


/* =========================================
   TRACKING COMPONENT
========================================= */

export default function Tracking({

    order,
    admin,
    riderMode = false,
    onClose

}) {


    /* =====================================
       TRACKING STATES
    ===================================== */

    const [data, setData] = useState(order);

    const [now, setNow] = useState(Date.now());

    const [error, setError] = useState("");

    const [minutes, setMinutes] = useState(15);

    const [sharing, setSharing] = useState(false);

    const [route, setRoute] = useState(null);

    const [editing, setEditing] = useState(false);

    const [draft, setDraft] = useState(null);

    const [saving, setSaving] = useState(false);


    /* =====================================
       TRACKING REFERENCES
    ===================================== */

    const watch = useRef(null);

    const pending = useRef(Promise.resolve());

    const last = useRef(0);

    const alive = useRef(true);

    const enabled = useRef(false);

    const closing = useRef(false);

    const revision = useRef(0);


    /* =====================================
       API CONFIGURATION
    ===================================== */

    const orderId = order._id;

    const trackingPath =
        `/orders/${orderId}/tracking`;

    const updatePath =
        `/admin/orders/${orderId}/tracking`;

    const routingURL =
        import.meta.env.VITE_ROUTING_URL;

    const canManageTracking =
        admin || riderMode;


    /* =====================================
       DELIVERY INFORMATION
    ===================================== */

    const active = activeStatus(data.status);

    const updatedAt = new Date(
        data.riderLocation?.updatedAt
    ).getTime();

    const gpsAge = now - updatedAt;

    const fresh = Boolean(

        data.trackingActive &&

        valid(data.riderLocation) &&

        Number.isFinite(updatedAt) &&

        gpsAge >= -5000 &&

        gpsAge < 30000

    );


    /* CURRENT RIDER LOCATION */

    const rider = active && fresh

        ? data.riderLocation

        : null;


    /* REMAINING DISTANCE */

    const km = distance(
        rider,
        data.deliveryLocation
    );


    /* RIDER NEAR CUSTOMER */

    const isNearby =

        active &&

        fresh &&

        km !== null &&

        km <= 0.05;


    /* CONTINUOUS RIDER GLOW */

    const isMoving =

        active &&

        fresh &&

        valid(rider);


    /* ESTIMATED ARRIVAL */

    const arrivalTime = new Date(
        data.estimatedArrivalAt
    ).getTime();

    const hasETA =

        Boolean(data.estimatedArrivalAt) &&

        Number.isFinite(arrivalTime);

    const remaining = hasETA

        ? Math.max(
            0,
            Math.ceil(
                (arrivalTime - now) / 60000
            )
        )

        : null;


    /* =====================================
       MAP STATUS LABEL
    ===================================== */

    const mapStatus = !active

        ? data.status

        : !fresh

            ? "Waiting for rider GPS"

            : isNearby

                ? "Rider is nearby"

                : "Live rider location";


    /* =====================================
       SAVE MISSING DELIVERY LOCATION
    ===================================== */

    async function savePin() {

        if (!valid(draft) || saving) return;

        if (!canAddPin(data, admin)) return;

        setSaving(true);

        setError("");

        try {

            const result = await api(

                `/orders/${orderId}/location`,

                "PATCH",

                {
                    deliveryLocation: draft
                }

            );

            if (alive.current) {

                revision.current++;

                setData(result);

                setEditing(false);

                setDraft(null);

            }

        } catch (error) {

            if (alive.current) {

                setError(error.message);

            }

        } finally {

            if (alive.current) {

                setSaving(false);

            }

        }

    }


    /* =====================================
       STOP LOCAL GPS WATCH
    ===================================== */

    function stopLocal() {

        enabled.current = false;

        if (watch.current !== null) {

            navigator.geolocation?.clearWatch(
                watch.current
            );

        }

        watch.current = null;

        setSharing(false);

    }


    /* =====================================
       POLL DELIVERY INFORMATION
    ===================================== */

    useEffect(() => {

        alive.current = true;

        let busy = false;

        let cancelled = false;


        async function poll() {

            if (busy || cancelled) return;

            busy = true;

            const currentRevision =
                revision.current;

            try {

                const result = await api(
                    trackingPath
                );

                if (

                    !cancelled &&

                    alive.current &&

                    currentRevision === revision.current

                ) {

                    setData(result);

                    if (!activeStatus(result.status)) {

                        stopLocal();

                    }

                }

            } catch (error) {

                if (!cancelled && alive.current) {

                    setError(error.message);

                }

            } finally {

                busy = false;

            }

        }


        /* INITIAL REQUEST */

        poll();


        /* UPDATE GPS EVERY FIVE SECONDS */

        const timer = setInterval(
            poll,
            5000
        );


        /* UPDATE COUNTDOWN EVERY SECOND */

        const clock = setInterval(() => {

            setNow(Date.now());

        }, 1000);


        /* CLEANUP */

        return () => {

            cancelled = true;

            alive.current = false;

            enabled.current = false;

            clearInterval(timer);

            clearInterval(clock);

            if (watch.current !== null) {

                navigator.geolocation?.clearWatch(
                    watch.current
                );

                watch.current = null;

            }

        };

    }, [trackingPath]);


    /* =====================================
       UPDATE TRACKING BACKEND
    ===================================== */

    async function update(body) {

        try {

            const result = await api(

                updatePath,

                "PATCH",

                body

            );

            if (alive.current) {

                revision.current++;

                setData(result);

                setError("");

                if (!activeStatus(result.status)) {

                    stopLocal();

                }

            }

            return result;

        } catch (error) {

            if (alive.current) {

                setError(error.message);

            }

            throw error;

        }

    }


    /* =====================================
       START LIVE GPS SHARING
    ===================================== */

    function start() {

        if (!canManageTracking || !active) {

            return;

        }

        if (!navigator.geolocation) {

            setError(
                "GPS is unavailable on this device."
            );

            return;

        }

        if (!window.isSecureContext) {

            setError(
                "GPS tracking requires a secure HTTPS connection."
            );

            return;

        }

        if (watch.current !== null) return;

        enabled.current = true;

        setSharing(true);

        setError("");

        last.current = 0;


        watch.current =
            navigator.geolocation.watchPosition(

                position => {

                    if (!enabled.current) return;

                    if (
                        Date.now() - last.current < 5000
                    ) return;

                    const location = {

                        latitude:
                            position.coords.latitude,

                        longitude:
                            position.coords.longitude

                    };

                    if (!valid(location)) return;

                    last.current = Date.now();


                    /* SEND GPS LOCATION */

                    pending.current = pending.current

                        .catch(() => {})

                        .then(() => {

                            if (!enabled.current) {

                                return null;

                            }

                            return update({
                                location
                            });

                        })

                        .catch(() => {});

                },

                error => {

                    if (alive.current) {

                        setError(
                            error.message ||
                            "Unable to access GPS location."
                        );

                        stopLocal();

                    }

                },

                {

                    enableHighAccuracy: true,

                    maximumAge: 3000,

                    timeout: 20000

                }

            );

    }


    /* =====================================
       STOP GPS SHARING
    ===================================== */

    async function stop() {

        stopLocal();

        await pending.current.catch(() => {});

        try {

            await update({

                active: false

            });

        } catch {

            // Error is handled by update().

        }

    }


    /* =====================================
       UPDATE ESTIMATED DELIVERY TIME
    ===================================== */

    async function updateETA() {

        const value = Number(minutes);

        if (

            !Number.isInteger(value) ||

            value < 1 ||

            value > 360

        ) {

            setError(
                "Enter estimated minutes between 1 and 360."
            );

            return;

        }

        try {

            await update({

                minutes: value

            });

        } catch {

            // Error is handled by update().

        }

    }


    /* =====================================
       CLOSE TRACKING PAGE
    ===================================== */

    async function close() {

        if (closing.current) return;

        closing.current = true;

        if (enabled.current || sharing) {

            await stop();

        }

        onClose();

    }


    /* =====================================
       FETCH DELIVERY ROAD ROUTE
    ===================================== */

    useEffect(() => {

        if (

            !routingURL ||

            !valid(rider) ||

            !valid(data.deliveryLocation)

        ) {

            setRoute(null);

            return;

        }

        const controller =
            new AbortController();

        const a = rider;

        const b = data.deliveryLocation;

        const baseURL =
            routingURL.replace(/\/+$/, "");

        const url =

            `${baseURL}/route/v1/driving/` +

            `${a.longitude},${a.latitude};` +

            `${b.longitude},${b.latitude}` +

            "?overview=full&geometries=geojson";


        fetch(url, {

            signal: controller.signal

        })

            .then(response => {

                if (!response.ok) {

                    throw new Error(
                        "Route unavailable"
                    );

                }

                return response.json();

            })

            .then(result => {

                if (controller.signal.aborted) {

                    return;

                }

                const road = result.routes?.[0];

                if (

                    !road ||

                    !Array.isArray(
                        road.geometry?.coordinates
                    )

                ) {

                    setRoute(null);

                    return;

                }

                setRoute({

                    points:
                        road.geometry.coordinates.map(

                            ([longitude, latitude]) => ({

                                longitude,

                                latitude

                            })

                        ),

                    km: road.distance / 1000,

                    minutes:
                        Math.ceil(road.duration / 60)

                });

            })

            .catch(() => {

                if (!controller.signal.aborted) {

                    setRoute(null);

                }

            });

        return () => controller.abort();

    }, [

        routingURL,

        rider?.latitude,

        rider?.longitude,

        data.deliveryLocation?.latitude,

        data.deliveryLocation?.longitude

    ]);


    /* =====================================
       TRACKING INTERFACE
    ===================================== */

    return createPortal(

        <div

            className="tracking-screen"

            role="dialog"

            aria-modal="true"

            aria-label="Track delivery"

        >


            {/* TRACKING HEADER */}

            <header className="tracking-header">

                <button
                    type="button"
                    onClick={close}
                >

                    ← Back to orders

                </button>

                <strong>Fresh Meat Shop</strong>

                <span>Track delivery</span>

            </header>


            <main className="tracking-main">

                <h2>Track delivery</h2>

                <p>

                    Order #

                    {String(orderId)
                        .slice(-8)
                        .toUpperCase()}

                    {" · "}

                    {data.status}

                </p>


                <div className="tracking-grid">


                    {/* DELIVERY TIMELINE */}

                    <aside className="tracking-panel tracking-timeline">

                        <h3>Delivery progress</h3>

                        {stages.map((stage, index) => {

                            const done =

                                index <=
                                stages.indexOf(data.status);

                            return (

                                <div

                                    key={stage}

                                    className={
                                        done ? "done" : ""
                                    }

                                >

                                    <span>

                                        {done ? "✓" : "○"}

                                    </span>

                                    {stage}

                                </div>

                            );

                        })}

                    </aside>


                    {/* LIVE DELIVERY MAP */}

                    <section className="tracking-map-wrap">

                        <Map

                            location={
                                data.deliveryLocation
                            }

                            rider={rider}

                            route={route?.points}

                            isMoving={isMoving}

                        />

                        <div

                            className={`tracking-map-label ${
                                isMoving ? "live" : ""
                            }`}

                        >

                            {isMoving && (

                                <span
                                    className="tracking-live-dot"
                                    aria-hidden="true"
                                />

                            )}

                            {mapStatus}

                        </div>

                    </section>


                    {/* DELIVERY INFORMATION */}

                    <aside className="tracking-panel tracking-summary">

                        <h3>Delivery information</h3>

                        <small>Arriving in</small>

                        <strong className="tracking-eta">

                            {!active

                                ? "—"

                                : remaining === null

                                    ? "Not set"

                                    : remaining === 0

                                        ? "Expected soon"

                                        : `${remaining} min`

                            }

                        </strong>


                        {/* NEARBY INDICATOR */}

                        {isNearby && (

                            <div className="tracking-nearby">

                                Your rider is nearby.

                            </div>

                        )}


                        {/* ESTIMATED ARRIVAL */}

                        <small>Estimated arrival</small>

                        <strong>

                            {active && hasETA

                                ? new Date(arrivalTime)
                                    .toLocaleTimeString(

                                        "en-PH",

                                        {

                                            timeZone:
                                                "Asia/Manila",

                                            hour: "numeric",

                                            minute: "2-digit"

                                        }

                                    )

                                : "—"

                            }

                        </strong>


                        {/* REMAINING DISTANCE */}

                        <small>

                            {route

                                ? "Road distance"

                                : "Straight-line distance"

                            }

                        </small>

                        <strong>

                            {route

                                ? `${route.km.toFixed(2)} km`

                                : km === null

                                    ? "—"

                                    : `${km.toFixed(2)} km`

                            }

                        </strong>

                        {route && (

                            <small>

                                Route estimate:{" "}

                                {route.minutes} min

                            </small>

                        )}


                        {/* GPS CONNECTION STATUS */}

                        <small>

                            {!active

                                ? "Live tracking inactive"

                                : fresh

                                    ? "GPS updated recently"

                                    : "No recent GPS update"

                            }

                        </small>


                        {/* MISSING CUSTOMER PIN */}

                        {!valid(data.deliveryLocation) && (

                            <>

                                <p>No customer map pin saved.</p>

                                {canAddPin(data, admin)

                                    ? (

                                        <button

                                            type="button"

                                            className="track-order-button"

                                            disabled={saving}

                                            onClick={() => {

                                                setEditing(v => !v);

                                                setDraft(null);

                                            }}

                                        >

                                            {editing

                                                ? "Cancel location selection"

                                                : "Add delivery location"

                                            }

                                        </button>

                                    )

                                    : active && !admin

                                        ? (

                                            <p>

                                                Contact the shop to add
                                                your location while
                                                delivery is underway.

                                            </p>

                                        )

                                        : null

                                }

                            </>

                        )}


                        {/* ADMIN AND RIDER CONTROLS */}

                        {canManageTracking && active && (

                            <div className="tracking-admin">

                                <label>

                                    Estimated minutes

                                    <input

                                        type="number"

                                        min="1"

                                        max="360"

                                        value={minutes}

                                        onChange={event =>

                                            setMinutes(
                                                event.target.value
                                            )

                                        }

                                    />

                                </label>

                                <button

                                    type="button"

                                    onClick={updateETA}

                                >

                                    Update ETA

                                </button>

                                <button

                                    type="button"

                                    onClick={
                                        sharing ? stop : start
                                    }

                                >

                                    {sharing

                                        ? "Stop GPS sharing"

                                        : "Start GPS sharing"

                                    }

                                </button>

                                {!sharing &&
                                    data.trackingActive && (

                                    <button

                                        type="button"

                                        onClick={stop}

                                    >

                                        Clear shared location

                                    </button>

                                )}

                                <small>

                                    Keep this page open and
                                    your phone unlocked while
                                    sharing GPS.

                                </small>

                            </div>

                        )}


                        {/* ERROR MESSAGE */}

                        {error && (

                            <p

                                className="tracking-error"

                                role="alert"

                            >

                                {error}

                            </p>

                        )}

                    </aside>

                </div>


                {/* ADD MISSING DELIVERY LOCATION */}

                {editing && canAddPin(data, admin) && (

                    <section className="tracking-panel tracking-pin-editor">

                        <h3>Add location to this order</h3>

                        <p>{order.address}</p>

                        {admin && (

                            <p>

                                Confirm the exact location
                                with the customer before saving.

                            </p>

                        )}

                        <LocationPicker

                            value={draft}

                            onChange={setDraft}

                            disabled={saving}

                        />

                        <button

                            type="button"

                            className="track-order-button"

                            disabled={
                                !valid(draft) || saving
                            }

                            onClick={savePin}

                        >

                            {saving

                                ? "Saving..."

                                : "Save delivery location"

                            }

                        </button>

                    </section>

                )}


                {/* COLLAPSIBLE ORDER DETAILS */}

                <div className="tracking-details">

                    <details>

                        <summary>

                            Order details · {money(order.total)}

                        </summary>

                        {order.items?.map((item, index) => (

                            <p key={index}>

                                {item.name}

                                {" × "}

                                {item.quantity}

                                {" "}

                                {item.unit}

                            </p>

                        ))}

                    </details>


                    {/* COLLAPSIBLE DELIVERY ADDRESS */}

                    <details>

                        <summary>

                            Delivery location

                        </summary>

                        <p>{order.address}</p>

                        <p>

                            {order.location}

                            {" · "}

                            {order.window}

                        </p>

                        {canManageTracking &&
                            valid(data.deliveryLocation) && (

                            <a

                                href={

                                    "https://www.google.com/maps/dir/?api=1" +

                                    `&destination=${data.deliveryLocation.latitude},${data.deliveryLocation.longitude}`

                                }

                                target="_blank"

                                rel="noopener noreferrer"

                            >

                                Get directions

                            </a>

                        )}

                    </details>

                </div>

            </main>

        </div>,

        document.body

    );

}

import React, {
    useEffect,
    useRef,
    useState
} from "react";

import { createPortal } from "react-dom";

import { api } from "../services/api";
import { stages, money } from "../utils/constants";

import Map from "./Map";
import LocationPicker from "./LocationPicker";

import "../styles/tracking.css";


/* =========================================
   DELIVERY STATUS
========================================= */

export const activeStatus = status => [

    "Out for delivery",
    "On the way to your house"

].includes(status);


/* =========================================
   VALIDATE MAP COORDINATES
========================================= */

export const valid = point =>

    Number.isFinite(point?.latitude) &&
    Number.isFinite(point?.longitude) &&
    Math.abs(point.latitude) <= 85 &&
    Math.abs(point.longitude) <= 180;


/* =========================================
   CHECK LOCATION PERMISSION
========================================= */

export const canAddPin = (order, admin) =>

    !valid(order.deliveryLocation) &&

    [

        "Pending",
        "Confirmed",
        "Preparing",

        ...(admin ? [

            "Out for delivery",
            "On the way to your house"

        ] : [])

    ].includes(order.status);


/* =========================================
   CALCULATE DISTANCE IN KILOMETERS
========================================= */

function distance(a, b) {

    if (!valid(a) || !valid(b)) {

        return null;

    }

    const radians = Math.PI / 180;

    const q =

        Math.sin(
            (b.latitude - a.latitude) *
            radians / 2
        ) ** 2 +

        Math.cos(a.latitude * radians) *

        Math.cos(b.latitude * radians) *

        Math.sin(
            (b.longitude - a.longitude) *
            radians / 2
        ) ** 2;

    return 12742 * Math.asin(
        Math.sqrt(Math.min(1, Math.max(0, q)))
    );

}


/* =========================================
   TRACKING COMPONENT
========================================= */

export default function Tracking({

    order,
    admin,
    riderMode = false,
    onClose

}) {


    /* =====================================
       TRACKING STATES
    ===================================== */

    const [data, setData] = useState(order);

    const [now, setNow] = useState(Date.now());

    const [error, setError] = useState("");

    const [minutes, setMinutes] = useState(15);

    const [sharing, setSharing] = useState(false);

    const [route, setRoute] = useState(null);

    const [editing, setEditing] = useState(false);

    const [draft, setDraft] = useState(null);

    const [saving, setSaving] = useState(false);


    /* =====================================
       TRACKING REFERENCES
    ===================================== */

    const watch = useRef(null);

    const pending = useRef(Promise.resolve());

    const last = useRef(0);

    const alive = useRef(true);

    const enabled = useRef(false);

    const closing = useRef(false);

    const revision = useRef(0);


    /* =====================================
       API CONFIGURATION
    ===================================== */

    const orderId = order._id;

    const trackingPath =
        `/orders/${orderId}/tracking`;

    const updatePath =
        `/admin/orders/${orderId}/tracking`;

    const routingURL =
        import.meta.env.VITE_ROUTING_URL;

    const canManageTracking =
        admin || riderMode;


    /* =====================================
       DELIVERY INFORMATION
    ===================================== */

    const active = activeStatus(data.status);

    const updatedAt = new Date(
        data.riderLocation?.updatedAt
    ).getTime();

    const gpsAge = now - updatedAt;

    const fresh = Boolean(

        data.trackingActive &&

        valid(data.riderLocation) &&

        Number.isFinite(updatedAt) &&

        gpsAge >= -5000 &&

        gpsAge < 30000

    );


    /* CURRENT RIDER LOCATION */

    const rider = active && fresh

        ? data.riderLocation

        : null;


    /* REMAINING DISTANCE */

    const km = distance(
        rider,
        data.deliveryLocation
    );


    /* RIDER NEAR CUSTOMER */

    const isNearby =

        active &&

        fresh &&

        km !== null &&

        km <= 0.05;


    /* CONTINUOUS RIDER GLOW */

    const isMoving =

        active &&

        fresh &&

        valid(rider);


    /* ESTIMATED ARRIVAL */

    const arrivalTime = new Date(
        data.estimatedArrivalAt
    ).getTime();

    const hasETA =

        Boolean(data.estimatedArrivalAt) &&

        Number.isFinite(arrivalTime);

    const remaining = hasETA

        ? Math.max(
            0,
            Math.ceil(
                (arrivalTime - now) / 60000
            )
        )

        : null;


    /* =====================================
       MAP STATUS LABEL
    ===================================== */

    const mapStatus = !active

        ? data.status

        : !fresh

            ? "Waiting for rider GPS"

            : isNearby

                ? "Rider is nearby"

                : "Live rider location";


    /* =====================================
       SAVE MISSING DELIVERY LOCATION
    ===================================== */

    async function savePin() {

        if (!valid(draft) || saving) return;

        if (!canAddPin(data, admin)) return;

        setSaving(true);

        setError("");

        try {

            const result = await api(

                `/orders/${orderId}/location`,

                "PATCH",

                {
                    deliveryLocation: draft
                }

            );

            if (alive.current) {

                revision.current++;

                setData(result);

                setEditing(false);

                setDraft(null);

            }

        } catch (error) {

            if (alive.current) {

                setError(error.message);

            }

        } finally {

            if (alive.current) {

                setSaving(false);

            }

        }

    }


    /* =====================================
       STOP LOCAL GPS WATCH
    ===================================== */

    function stopLocal() {

        enabled.current = false;

        if (watch.current !== null) {

            navigator.geolocation?.clearWatch(
                watch.current
            );

        }

        watch.current = null;

        setSharing(false);

    }


    /* =====================================
       POLL DELIVERY INFORMATION
    ===================================== */

    useEffect(() => {

        alive.current = true;

        let busy = false;

        let cancelled = false;


        async function poll() {

            if (busy || cancelled) return;

            busy = true;

            const currentRevision =
                revision.current;

            try {

                const result = await api(
                    trackingPath
                );

                if (

                    !cancelled &&

                    alive.current &&

                    currentRevision === revision.current

                ) {

                    setData(result);

                    if (!activeStatus(result.status)) {

                        stopLocal();

                    }

                }

            } catch (error) {

                if (!cancelled && alive.current) {

                    setError(error.message);

                }

            } finally {

                busy = false;

            }

        }


        /* INITIAL REQUEST */

        poll();


        /* UPDATE GPS EVERY FIVE SECONDS */

        const timer = setInterval(
            poll,
            5000
        );


        /* UPDATE COUNTDOWN EVERY SECOND */

        const clock = setInterval(() => {

            setNow(Date.now());

        }, 1000);


        /* CLEANUP */

        return () => {

            cancelled = true;

            alive.current = false;

            enabled.current = false;

            clearInterval(timer);

            clearInterval(clock);

            if (watch.current !== null) {

                navigator.geolocation?.clearWatch(
                    watch.current
                );

                watch.current = null;

            }

        };

    }, [trackingPath]);


    /* =====================================
       UPDATE TRACKING BACKEND
    ===================================== */

    async function update(body) {

        try {

            const result = await api(

                updatePath,

                "PATCH",

                body

            );

            if (alive.current) {

                revision.current++;

                setData(result);

                setError("");

                if (!activeStatus(result.status)) {

                    stopLocal();

                }

            }

            return result;

        } catch (error) {

            if (alive.current) {

                setError(error.message);

            }

            throw error;

        }

    }


    /* =====================================
       START LIVE GPS SHARING
    ===================================== */

    function start() {

        if (!canManageTracking || !active) {

            return;

        }

        if (!navigator.geolocation) {

            setError(
                "GPS is unavailable on this device."
            );

            return;

        }

        if (!window.isSecureContext) {

            setError(
                "GPS tracking requires a secure HTTPS connection."
            );

            return;

        }

        if (watch.current !== null) return;

        enabled.current = true;

        setSharing(true);

        setError("");

        last.current = 0;


        watch.current =
            navigator.geolocation.watchPosition(

                position => {

                    if (!enabled.current) return;

                    if (
                        Date.now() - last.current < 5000
                    ) return;

                    const location = {

                        latitude:
                            position.coords.latitude,

                        longitude:
                            position.coords.longitude

                    };

                    if (!valid(location)) return;

                    last.current = Date.now();


                    /* SEND GPS LOCATION */

                    pending.current = pending.current

                        .catch(() => {})

                        .then(() => {

                            if (!enabled.current) {

                                return null;

                            }

                            return update({
                                location
                            });

                        })

                        .catch(() => {});

                },

                error => {

                    if (alive.current) {

                        setError(
                            error.message ||
                            "Unable to access GPS location."
                        );

                        stopLocal();

                    }

                },

                {

                    enableHighAccuracy: true,

                    maximumAge: 3000,

                    timeout: 20000

                }

            );

    }


    /* =====================================
       STOP GPS SHARING
    ===================================== */

    async function stop() {

        stopLocal();

        await pending.current.catch(() => {});

        try {

            await update({

                active: false

            });

        } catch {

            // Error is handled by update().

        }

    }


    /* =====================================
       UPDATE ESTIMATED DELIVERY TIME
    ===================================== */

    async function updateETA() {

        const value = Number(minutes);

        if (

            !Number.isInteger(value) ||

            value < 1 ||

            value > 360

        ) {

            setError(
                "Enter estimated minutes between 1 and 360."
            );

            return;

        }

        try {

            await update({

                minutes: value

            });

        } catch {

            // Error is handled by update().

        }

    }


    /* =====================================
       CLOSE TRACKING PAGE
    ===================================== */

    async function close() {

        if (closing.current) return;

        closing.current = true;

        if (enabled.current || sharing) {

            await stop();

        }

        onClose();

    }


    /* =====================================
       FETCH DELIVERY ROAD ROUTE
    ===================================== */

    useEffect(() => {

        if (

            !routingURL ||

            !valid(rider) ||

            !valid(data.deliveryLocation)

        ) {

            setRoute(null);

            return;

        }

        const controller =
            new AbortController();

        const a = rider;

        const b = data.deliveryLocation;

        const baseURL =
            routingURL.replace(/\/+$/, "");

        const url =

            `${baseURL}/route/v1/driving/` +

            `${a.longitude},${a.latitude};` +

            `${b.longitude},${b.latitude}` +

            "?overview=full&geometries=geojson";


        fetch(url, {

            signal: controller.signal

        })

            .then(response => {

                if (!response.ok) {

                    throw new Error(
                        "Route unavailable"
                    );

                }

                return response.json();

            })

            .then(result => {

                if (controller.signal.aborted) {

                    return;

                }

                const road = result.routes?.[0];

                if (

                    !road ||

                    !Array.isArray(
                        road.geometry?.coordinates
                    )

                ) {

                    setRoute(null);

                    return;

                }

                setRoute({

                    points:
                        road.geometry.coordinates.map(

                            ([longitude, latitude]) => ({

                                longitude,

                                latitude

                            })

                        ),

                    km: road.distance / 1000,

                    minutes:
                        Math.ceil(road.duration / 60)

                });

            })

            .catch(() => {

                if (!controller.signal.aborted) {

                    setRoute(null);

                }

            });

        return () => controller.abort();

    }, [

        routingURL,

        rider?.latitude,

        rider?.longitude,

        data.deliveryLocation?.latitude,

        data.deliveryLocation?.longitude

    ]);


    /* =====================================
       TRACKING INTERFACE
    ===================================== */

    return createPortal(

        <div

            className="tracking-screen"

            role="dialog"

            aria-modal="true"

            aria-label="Track delivery"

        >


            {/* TRACKING HEADER */}

            <header className="tracking-header">

                <button
                    type="button"
                    onClick={close}
                >

                    ← Back to orders

                </button>

                <strong>Fresh Meat Shop</strong>

                <span>Track delivery</span>

            </header>


            <main className="tracking-main">

                <h2>Track delivery</h2>

                <p>

                    Order #

                    {String(orderId)
                        .slice(-8)
                        .toUpperCase()}

                    {" · "}

                    {data.status}

                </p>


                <div className="tracking-grid">


                    {/* DELIVERY TIMELINE */}

                    <aside className="tracking-panel tracking-timeline">

                        <h3>Delivery progress</h3>

                        {stages.map((stage, index) => {

                            const done =

                                index <=
                                stages.indexOf(data.status);

                            return (

                                <div

                                    key={stage}

                                    className={
                                        done ? "done" : ""
                                    }

                                >

                                    <span>

                                        {done ? "✓" : "○"}

                                    </span>

                                    {stage}

                                </div>

                            );

                        })}

                    </aside>


                    {/* LIVE DELIVERY MAP */}

                    <section className="tracking-map-wrap">

                        <Map

                            location={
                                data.deliveryLocation
                            }

                            rider={rider}

                            route={route?.points}

                            isMoving={isMoving}

                        />

                        <div

                            className={`tracking-map-label ${
                                isMoving ? "live" : ""
                            }`}

                        >

                            {isMoving && (

                                <span
                                    className="tracking-live-dot"
                                    aria-hidden="true"
                                />

                            )}

                            {mapStatus}

                        </div>

                    </section>


                    {/* DELIVERY INFORMATION */}

                    <aside className="tracking-panel tracking-summary">

                        <h3>Delivery information</h3>

                        <small>Arriving in</small>

                        <strong className="tracking-eta">

                            {!active

                                ? "—"

                                : remaining === null

                                    ? "Not set"

                                    : remaining === 0

                                        ? "Expected soon"

                                        : `${remaining} min`

                            }

                        </strong>


                        {/* NEARBY INDICATOR */}

                        {isNearby && (

                            <div className="tracking-nearby">

                                Your rider is nearby.

                            </div>

                        )}


                        {/* ESTIMATED ARRIVAL */}

                        <small>Estimated arrival</small>

                        <strong>

                            {active && hasETA

                                ? new Date(arrivalTime)
                                    .toLocaleTimeString(

                                        "en-PH",

                                        {

                                            timeZone:
                                                "Asia/Manila",

                                            hour: "numeric",

                                            minute: "2-digit"

                                        }

                                    )

                                : "—"

                            }

                        </strong>


                        {/* REMAINING DISTANCE */}

                        <small>

                            {route

                                ? "Road distance"

                                : "Straight-line distance"

                            }

                        </small>

                        <strong>

                            {route

                                ? `${route.km.toFixed(2)} km`

                                : km === null

                                    ? "—"

                                    : `${km.toFixed(2)} km`

                            }

                        </strong>

                        {route && (

                            <small>

                                Route estimate:{" "}

                                {route.minutes} min

                            </small>

                        )}


                        {/* GPS CONNECTION STATUS */}

                        <small>

                            {!active

                                ? "Live tracking inactive"

                                : fresh

                                    ? "GPS updated recently"

                                    : "No recent GPS update"

                            }

                        </small>


                        {/* MISSING CUSTOMER PIN */}

                        {!valid(data.deliveryLocation) && (

                            <>

                                <p>No customer map pin saved.</p>

                                {canAddPin(data, admin)

                                    ? (

                                        <button

                                            type="button"

                                            className="track-order-button"

                                            disabled={saving}

                                            onClick={() => {

                                                setEditing(v => !v);

                                                setDraft(null);

                                            }}

                                        >

                                            {editing

                                                ? "Cancel location selection"

                                                : "Add delivery location"

                                            }

                                        </button>

                                    )

                                    : active && !admin

                                        ? (

                                            <p>

                                                Contact the shop to add
                                                your location while
                                                delivery is underway.

                                            </p>

                                        )

                                        : null

                                }

                            </>

                        )}


                        {/* ADMIN AND RIDER CONTROLS */}

                        {canManageTracking && active && (

                            <div className="tracking-admin">

                                <label>

                                    Estimated minutes

                                    <input

                                        type="number"

                                        min="1"

                                        max="360"

                                        value={minutes}

                                        onChange={event =>

                                            setMinutes(
                                                event.target.value
                                            )

                                        }

                                    />

                                </label>

                                <button

                                    type="button"

                                    onClick={updateETA}

                                >

                                    Update ETA

                                </button>

                                <button

                                    type="button"

                                    onClick={
                                        sharing ? stop : start
                                    }

                                >

                                    {sharing

                                        ? "Stop GPS sharing"

                                        : "Start GPS sharing"

                                    }

                                </button>

                                {!sharing &&
                                    data.trackingActive && (

                                    <button

                                        type="button"

                                        onClick={stop}

                                    >

                                        Clear shared location

                                    </button>

                                )}

                                <small>

                                    Keep this page open and
                                    your phone unlocked while
                                    sharing GPS.

                                </small>

                            </div>

                        )}


                        {/* ERROR MESSAGE */}

                        {error && (

                            <p

                                className="tracking-error"

                                role="alert"

                            >

                                {error}

                            </p>

                        )}

                    </aside>

                </div>


                {/* ADD MISSING DELIVERY LOCATION */}

                {editing && canAddPin(data, admin) && (

                    <section className="tracking-panel tracking-pin-editor">

                        <h3>Add location to this order</h3>

                        <p>{order.address}</p>

                        {admin && (

                            <p>

                                Confirm the exact location
                                with the customer before saving.

                            </p>

                        )}

                        <LocationPicker

                            value={draft}

                            onChange={setDraft}

                            disabled={saving}

                        />

                        <button

                            type="button"

                            className="track-order-button"

                            disabled={
                                !valid(draft) || saving
                            }

                            onClick={savePin}

                        >

                            {saving

                                ? "Saving..."

                                : "Save delivery location"

                            }

                        </button>

                    </section>

                )}


                {/* COLLAPSIBLE ORDER DETAILS */}

                <div className="tracking-details">

                    <details>

                        <summary>

                            Order details · {money(order.total)}

                        </summary>

                        {order.items?.map((item, index) => (

                            <p key={index}>

                                {item.name}

                                {" × "}

                                {item.quantity}

                                {" "}

                                {item.unit}

                            </p>

                        ))}

                    </details>


                    {/* COLLAPSIBLE DELIVERY ADDRESS */}

                    <details>

                        <summary>

                            Delivery location

                        </summary>

                        <p>{order.address}</p>

                        <p>

                            {order.location}

                            {" · "}

                            {order.window}

                        </p>

                        {canManageTracking &&
                            valid(data.deliveryLocation) && (

                            <a

                                href={

                                    "https://www.google.com/maps/dir/?api=1" +

                                    `&destination=${data.deliveryLocation.latitude},${data.deliveryLocation.longitude}`

                                }

                                target="_blank"

                                rel="noopener noreferrer"

                            >

                                Get directions

                            </a>

                        )}

                    </details>

                </div>

            </main>

        </div>,

        document.body

    );

}
