import React, { useState } from "react";
import Checkout from "./Checkout";
import { money } from "../utils/constants";
import "../styles/cart.css";

const stepFor = p => p.unit === "kg" ? 0.25 : 1;
const maxFor = p => {
    const stock = Number(p.stock);
    return Number.isFinite(stock) && stock >= 0
        ? Math.floor(stock / stepFor(p)) * stepFor(p) : 0;
};
const lineCents = (p, quantity) => Math.round(Number(p.price) * Number(quantity) * 100);
const validItem = ({ p, quantity }) => p && p.available !== false &&
    Number.isFinite(Number(p.price)) && Number(p.price) > 0 &&
    Number.isFinite(Number(quantity)) && Number(quantity) > 0 &&
    Number(quantity) <= Math.min(maxFor(p), 1000) &&
    Number.isInteger(Number(quantity) / stepFor(p));

function formatTime(value) {
    const [h, m] = String(value || "").split(":").map(Number);
    return Number.isInteger(h) && Number.isInteger(m) && h >= 0 && h < 24 && m >= 0 && m < 60
        ? `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}` : value;
}

function QuantityInput({ product, quantity, update }) {
    const [draft, setDraft] = useState(null);
    const step = stepFor(product);
    const maximum = Math.min(maxFor(product), 1000);
    return <input aria-label={`${product.name} quantity`} type="number"
        inputMode={step === 1 ? "numeric" : "decimal"}
        min={step} max={Math.max(step, maximum)} step={step}
        disabled={maximum < step || product.available === false}
        value={draft ?? quantity}
        onFocus={() => setDraft(String(quantity))}
        onChange={e => setDraft(e.target.value)}
        onBlur={() => {
            if (draft !== null && draft.trim() !== "" && Number.isFinite(Number(draft))) {
                update(product, Math.max(step, Number(draft)));
            }
            setDraft(null);
        }}
        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} />;
}

export default function Cart({ user, tab, T, schedules = [], C, run, refresh, entries = [] }) {
    function removeProduct(id) {
        C(previous => { const next = { ...previous }; delete next[id]; return next; });
    }

    function updateQuantity(product, value) {
        if (value === "" || product.available === false) return;
        const quantity = Number(value);
        if (!Number.isFinite(quantity) || !Number.isFinite(Number(product.stock)) || Number(product.stock) < 0) return;
        const step = stepFor(product);
        const maximum = Math.min(maxFor(product), 1000);
        const nextQuantity = Math.max(0, Math.min(maximum, Math.round(quantity / step) * step));
        C(previous => {
            const next = { ...previous };
            if (nextQuantity === 0) delete next[product._id];
            else next[product._id] = nextQuantity;
            return next;
        });
    }

    if (tab !== "Cart") return null;
    if (!entries.length) return <section className="cart-empty">
        <div className="cart-empty-icon">🛒</div>
        <h2>Your cart is empty</h2>
        <p>Browse our available products and add something to your cart.</p>
        <button type="button" onClick={() => T("Shop")}>Continue shopping</button>
    </section>;

    const invalid = entries.some(item => !validItem(item));
    const total = entries.reduce((sum, { p, quantity }) => {
        const cents = p ? lineCents(p, quantity) : NaN;
        return sum + (Number.isFinite(cents) ? cents : 0);
    }, 0) / 100;
    const areas = schedules.filter(s => s.available !== false)
        .sort((a, b) => String(a.start).localeCompare(String(b.start)));

    return <section className="cart-page">
        <div className="cart-heading">
            <div><h2>Your cart</h2><p>Review your products before ordering.</p></div>
            <span className="cart-item-count">{entries.length} {entries.length === 1 ? "product" : "products"}</span>
        </div>
        <div className="cart-layout">
            <div className="cart-products">
                {entries.map(({ p, quantity }, index) => {
                    if (!p) return <article className="cart-product" key={`missing-${index}`}>Product unavailable. Refresh your cart.</article>;
                    const qty = Number(quantity);
                    const step = stepFor(p);
                    const maximum = Math.min(maxFor(p), 1000);
                    const amount = lineCents(p, qty) / 100;
                    return <article className="cart-product" key={p._id}>
                        <div className="cart-product-image">{p.image ? <img src={p.image} alt={p.name} loading="lazy" /> : <span>🥩</span>}</div>
                        <div className="cart-product-info">
                            <small className="cart-category">{p.category}</small>
                            <h3>{p.name}</h3>
                            <span className="cart-unit-price">{money(p.price)} / {p.unit}</span>
                            <small className="cart-stock">{p.available === false ? "Unavailable" : `${maxFor(p)} ${p.unit} available`}</small>
                            <div className="cart-quantity">
                                <button type="button" aria-label={`Decrease ${p.name} quantity`} disabled={qty <= step || p.available === false || maximum < step} onClick={() => updateQuantity(p, qty - step)}>−</button>
                                <QuantityInput product={p} quantity={qty} update={updateQuantity} />
                                <button type="button" aria-label={`Increase ${p.name} quantity`} disabled={qty + step > maximum || p.available === false} onClick={() => updateQuantity(p, qty + step)}>+</button>
                                <span>{p.unit}</span>
                            </div>
                            {!validItem({ p, quantity }) && <small className="cart-stock-warning">Update the quantity or remove this unavailable product.</small>}
                        </div>
                        <div className="cart-product-actions">
                            <strong className="cart-product-total">{Number.isFinite(amount) ? money(amount) : "Unavailable"}</strong>
                            <button type="button" className="cart-remove" onClick={() => removeProduct(p._id)}>Remove</button>
                        </div>
                    </article>;
                })}
                <button type="button" className="continue-shopping" onClick={() => T("Shop")}>← Continue shopping</button>
            </div>
            <div className="cart-summary">
                <h3>Order summary</h3>
                <div className="summary-row"><span>Subtotal</span><strong>{money(total)}</strong></div>
                <div className="summary-row"><span>Delivery fee</span><span>Free</span></div>
                <div className="summary-total"><span>Total amount</span><strong>{money(total)}</strong></div>
                <div className="cart-delivery-info">
                    <strong>Sunday delivery</strong><p>Delivery time depends on your selected location.</p>
                    {areas.map(s => <div className="cart-schedule" key={s._id || s.name}><strong>{s.name}</strong><span>{formatTime(s.start)} – {formatTime(s.end)}</span></div>)}
                    {!areas.length && <p>No delivery locations currently available.</p>}
                </div>
                {invalid ? <p className="cart-stock-warning" role="alert">Please update unavailable products or invalid quantities before checking out.</p> :
                    <div className="cart-checkout"><Checkout {...{ user, T, run, entries, C, refresh, schedules }} /></div>}
            </div>
        </div>
    </section>;
}
