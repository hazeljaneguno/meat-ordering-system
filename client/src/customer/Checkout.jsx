import LocationPicker from "../delivery/LocationPicker";
import React, { useState, useEffect, useRef } from "react";
import { api } from "../services/api";
import { money } from "../utils/constants";
import "../styles/checkout.css";
import "../styles/saved-delivery.css";

function getNextSunday() {
    const local = new Date(Date.now() + 8 * 3600000);
    local.setUTCDate(local.getUTCDate() + ((7 - local.getUTCDay()) % 7 || 7));
    return local.toLocaleDateString("en-PH", {
        weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC"
    });
}

function formatTime(value) {
    const [h, m] = String(value || "").split(":").map(Number);
    return Number.isFinite(h) && Number.isFinite(m)
        ? `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}` : value;
}

const empty = { phone: "", address: "", schedule: "" };
const normalize = d => ({
    phone: d?.phone || "", address: d?.address || "",
    schedule: String(d?.schedule?._id || d?.schedule || ""),
    deliveryLocation: Number.isFinite(d?.deliveryLocation?.latitude) && Number.isFinite(d?.deliveryLocation?.longitude) ? d.deliveryLocation : null
});
const validPhone = p => /^(09\d{9}|\+639\d{9})$/.test(p);
const cleanPhone = p => p.replace(/[\s-]/g, "");

export default function Checkout({ user, T, entries = [], C, refresh, schedules = [] }) {
    // Remount when the authenticated account changes.
    if (!user) return <div className="checkout-signin">
        <h3>Ready to order?</h3>
        <button type="button" onClick={() => T("Login")}>Sign in to order</button>
    </div>;
    return <CustomerCheckout key={user.token || user._id || user.id}
        {...{ user, T, entries, C, refresh, schedules }} />;
}

function CustomerCheckout({ user, T, entries, C, refresh, schedules }) {
    const [saved, setSaved] = useState(null);
    const [draft, setDraft] = useState(empty);
    const [editing, setEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [retry, setRetry] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const lock = useRef(false);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadFailed(false);
        setError("");
        api("/profile").then(profile => {
            if (!active) return;
            const delivery = normalize(profile.delivery);
            const complete = validPhone(delivery.phone) && delivery.address.trim() && delivery.schedule;
            setSaved(complete ? delivery : null);
            setDraft(delivery);
            setEditing(!complete);
        }).catch(e => {
            if (active) { setError(e.message); setLoadFailed(true); }
        }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [retry]);

    const areas = schedules.filter(s => s.available !== false)
        .sort((a,b) => String(a.start).localeCompare(String(b.start)));
    const savedArea = areas.find(s => String(s._id) === saved?.schedule);
    const draftArea = areas.find(s => String(s._id) === draft.schedule)
        || (!draft.schedule && areas.length === 1 ? areas[0] : null);
    const total = entries.reduce((sum, {p, quantity}) =>
        sum + Math.round(Number(p.price) * Number(quantity) * 100), 0) / 100;

    function edit() {
        setDraft(saved || empty);
        setError("");
        setEditing(true);
    }

    async function saveDelivery() {
        if (lock.current) return;
        const phone = cleanPhone(draft.phone);
        const address = draft.address.trim();
        if (!validPhone(phone) || !address || address.length > 1000 || !draftArea) {
            setError("Enter a valid mobile number, complete address and available delivery area.");
            return;
        }
        lock.current = true; setBusy(true); setError("");
        try {
            const profile = await api("/profile/delivery", "PATCH", {
                phone, address, schedule: draftArea._id, deliveryLocation: draft.deliveryLocation || null
            });
            const delivery = normalize(profile.delivery);
            setSaved(delivery); setDraft(delivery); setEditing(false);
        } catch (e) { setError(e.message); }
        finally { lock.current = false; setBusy(false); }
    }

    async function placeOrder(event) {
        event.preventDefault();
        if (lock.current || editing || loading || loadFailed || !savedArea || !saved || !entries.length) return;
        if (entries.some(({p, quantity}) => !p || p.available === false ||
            !Number.isFinite(Number(quantity)) || Number(quantity) <= 0 ||
            !Number.isFinite(Number(p.stock)) || Number(quantity) > Number(p.stock) ||
            !Number.isInteger(Number(quantity) * (p.unit === "kg" ? 4 : 1)))) {
            setError("Some products are unavailable or have invalid quantities. Update your cart.");
            return;
        }
        if (!window.confirm(`Place order for ${money(total)}?\n${savedArea.name}\n${getNextSunday()}`)) return;
        lock.current = true; setBusy(true); setError("");
        try {
            await api("/orders", "POST", {
                phone: saved.phone, address: saved.address, schedule: savedArea._id, deliveryLocation: saved.deliveryLocation || null,
                items: entries.map(({p, quantity}) => ({product: p._id, quantity: Number(quantity)}))
            });
            C({});
            T("My orders");
            try { await refresh(); } catch (e) { console.warn("Order placed; refresh failed", e.message); }
        } catch (e) { setError(e.message); }
        finally { lock.current = false; setBusy(false); }
    }

    return <form className="checkout-form" onSubmit={placeOrder}>
        <div className="checkout-heading"><h3>Delivery details</h3><p>Sunday house-to-house delivery</p></div>
        {error && <div className="checkout-error" role="alert">{error}</div>}
        {loading ? <p role="status">Loading saved delivery address...</p> :
         loadFailed ? <button type="button" onClick={() => setRetry(n => n + 1)}>Retry loading address</button> :
         editing ? <section className="saved-delivery-editor">
            <strong>{user.name || "Customer"}</strong>
            <label htmlFor="delivery-phone">Contact number</label>
            <input id="delivery-phone" type="tel" autoComplete="tel" value={draft.phone}
                disabled={busy} onChange={e => setDraft(d => ({...d, phone:e.target.value}))}/>
            <fieldset className="delivery-area-fieldset">
                <legend>Delivery area</legend>
                <div className="delivery-area-list">
                    {areas.map(area => <label key={area._id} className={`delivery-area-card ${draftArea?._id === area._id ? "selected" : ""}`}>
                        <input type="radio" name="schedule" checked={draftArea?._id === area._id}
                            disabled={busy} onChange={() => setDraft(d => ({...d, schedule:String(area._id)}))}/>
                        <span className="delivery-area-icon" aria-hidden="true">📍</span>
                        <span className="delivery-area-content"><strong>{area.name}</strong>
                            <span className="delivery-area-day">Every Sunday</span>
                            <span className="delivery-area-time">{formatTime(area.start)} – {formatTime(area.end)}</span>
                        </span><span className="delivery-area-radio" aria-hidden="true"/>
                    </label>)}
                </div>
                {!areas.length && <p>No delivery locations available.</p>}
            </fieldset>
            <label htmlFor="delivery-address">Complete house address</label>
            <textarea id="delivery-address" rows={4} maxLength={1000} autoComplete="street-address"
                value={draft.address} disabled={busy} onChange={e => setDraft(d => ({...d,address:e.target.value}))}/>
            <LocationPicker value={draft.deliveryLocation} disabled={busy} onChange={deliveryLocation=>setDraft(d=>({...d,deliveryLocation}))}/>
            <div className="saved-delivery-actions">
                {saved && <button type="button" disabled={busy} onClick={() => {setDraft(saved);setEditing(false);setError("");}}>Cancel</button>}
                <button type="button" disabled={busy || !draftArea} onClick={saveDelivery}>{busy ? "Saving..." : "Save delivery details"}</button>
            </div>
         </section> : saved && <section className="saved-delivery-card">
            <div className="saved-delivery-heading"><strong>Delivery address</strong>
                <button type="button" disabled={busy} onClick={edit}>Edit</button></div>
            <strong>{user.name || "Customer"}</strong>
            <span>{saved.deliveryLocation ? "Map pin saved" : "No map pin — edit to add one"}</span><span>{saved.phone}</span><span>{saved.address}</span>
            <strong>{savedArea?.name || "Delivery area unavailable"}</strong>
            {savedArea ? <small className="saved-delivery-ok">✓ Saved delivery address</small> :
                <p role="alert">Please edit your address and select an available area before ordering.</p>}
         </section>}
        {!editing && savedArea && <div className="checkout-schedule">
            <h4>Scheduled delivery</h4>
            <div className="checkout-schedule-row"><span>Date</span><strong>{getNextSunday()}</strong></div>
            <div className="checkout-schedule-row"><span>Time</span><strong>{formatTime(savedArea.start)} – {formatTime(savedArea.end)}</strong></div>
            <p>
    Enable phone notifications to receive delivery
    updates and payment reminders.
</p>
        </div>}
        {/* ========================================
    PAYMENT INFORMATION
======================================== */}

<div className="checkout-payment-section">

    <h4>Payment information</h4>

    <div className="checkout-payment">

        <div className="payment-icon">
            ₱
        </div>

        <div className="payment-information">

            <strong>Cash payment</strong>

            <small>
                Pay upon delivery or after one week
                with admin approval.
            </small>

        </div>

        <span className="payment-selected">
            ✓
        </span>

    </div>

    <div className="checkout-payment-note">

        <strong>Payment arrangements</strong>

        <p>
            Customers approved for one-week payment
            will receive their payment deadline and
            reminders in Notifications.
        </p>

        <p>
            You can view your payment status and
            remaining balance in My orders.
        </p>

    </div>

</div>
        <div className="checkout-total">

    <span>Order total</span>

    <strong>{money(total)}</strong>

</div>
        <button type="submit" className="checkout-submit" disabled={busy || loading || loadFailed || editing || !savedArea || !saved || !entries.length}>
            {busy && !editing ? "Placing your order..." : "Place order"}
        </button>
        <p className="checkout-policy">Orders placed on Sunday are scheduled for the following week.</p>
    </form>;
}
