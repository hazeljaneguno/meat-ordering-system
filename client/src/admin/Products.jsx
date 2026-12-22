import React, { useState, useMemo } from "react";

import { api } from "../services/api";

import {
    money,
    blank
} from "../utils/constants";

import "../styles/products.css";


/* ========================================
   PRODUCT CONFIGURATION
======================================== */

const units = [
    { value: "kg", label: "Kilogram" },
    { value: "piece", label: "Piece" },
    { value: "pack", label: "Pack" },
    { value: "tray", label: "Tray" }
];


/* ========================================
   PRODUCTS COMPONENT
======================================== */

export default function Products({

    tab,
    T,
    products = [],
    edit,
    D,
    admin,
    run,
    refresh

}) {

    /* ====================================
       PRODUCT STATE
    ==================================== */

    const [search, setSearch] = useState("");

    const [category, setCategory] = useState("All");

    const [formOpen, setFormOpen] = useState(false);

    const [saving, setSaving] = useState(false);

    const [updating, setUpdating] = useState(null);

    const [error, setError] = useState("");


    /* ====================================
       PRODUCT COUNTS
    ==================================== */

    const activeCount = products.filter(
        p => p.available !== false
    ).length;

    const removedCount = products.filter(
        p => p.available === false
    ).length;


    /* ====================================
       FILTER PRODUCTS
    ==================================== */

    const visibleProducts = useMemo(() => {

        return products.filter(product =>

            tab === "Removed"

                ? product.available === false

                : product.available !== false

        );

    }, [products, tab]);


    /* ====================================
       PRODUCT CATEGORIES
    ==================================== */

    const categories = useMemo(() => {

        return [

            "All",

            ...new Set(
                visibleProducts
                    .map(p => p.category)
                    .filter(Boolean)
            )

        ];

    }, [visibleProducts]);


    /* ====================================
       SEARCH PRODUCTS
    ==================================== */

    const filteredProducts = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        return visibleProducts.filter(product => {

            const matchesCategory =
                category === "All" ||
                product.category === category;

            const matchesSearch = [

                product.name,
                product.category

            ].some(value =>

                String(value || "")
                    .toLowerCase()
                    .includes(keyword)

            );

            return matchesCategory && matchesSearch;

        });

    }, [visibleProducts, category, search]);


    /* ====================================
       OPEN ADD PRODUCT FORM
    ==================================== */

    function openAddForm() {

        D({
            ...blank,
            available: true
        });

        setError("");

        setFormOpen(true);

        T("Products");

    }


    /* ====================================
       OPEN EDIT PRODUCT FORM
    ==================================== */

    function openEditForm(product) {

        D({ ...product });

        setError("");

        setFormOpen(true);

        T("Products");

    }


    /* ====================================
       CLOSE PRODUCT FORM
    ==================================== */

    function closeForm() {

        if (saving) return;

        setFormOpen(false);

        setError("");

        D({ ...blank });

    }


    /* ====================================
       UPDATE FORM FIELD
    ==================================== */

    function updateField(field, value) {

        D(previous => ({

            ...previous,

            [field]: value

        }));

    }


    /* ====================================
       SAVE PRODUCT
    ==================================== */

    async function saveProduct(event) {

        event.preventDefault();

        if (saving) return;

        setError("");

        const price = Number(edit.price);

        const stock = Number(edit.stock);


        // Validate product name

        if (!String(edit.name || "").trim()) {

            setError("Please enter a product name.");

            return;

        }


        // Validate category

        if (!String(edit.category || "").trim()) {

            setError("Please enter a product category.");

            return;

        }


        // Validate price

        if (
            edit.price === "" ||
            !Number.isFinite(price) ||
            price <= 0
        ) {

            setError("Please enter a valid product price.");

            return;

        }


        // Validate stock

        if (
            edit.stock === "" ||
            !Number.isFinite(stock) ||
            stock < 0
        ) {

            setError("Please enter a valid stock quantity.");

            return;

        }


        // Validate product unit

        if (!units.some(unit => unit.value === edit.unit)) {

            setError("Please select a valid product unit.");

            return;

        }


        // Products sold individually require whole numbers

        if (
            edit.unit !== "kg" &&
            !Number.isInteger(stock)
        ) {

            setError(
                "Products sold by piece, pack or tray require whole-number stock."
            );

            return;

        }


        // Match the customer cart's kilogram increments

        if (
            edit.unit === "kg" &&
            !Number.isInteger(stock * 4)
        ) {

            setError(
                "Kilogram stock must use 0.25 kg increments."
            );

            return;

        }


        const body = {

            name: edit.name.trim(),

            category: edit.category.trim(),

            price,

            stock,

            unit: edit.unit

        };


        // New products are available by default

        if (!edit._id) {

            body.available = true;

        }


        setSaving(true);

        try {

            await run(async () => {

                await api(

                    edit._id

                        ? `/admin/products/${edit._id}`

                        : "/admin/products",

                    edit._id ? "PATCH" : "POST",

                    body

                );

                D({ ...blank });

                setFormOpen(false);

                await refresh();

            });

        } finally {

            setSaving(false);

        }

    }


    /* ====================================
       REMOVE OR RESTORE PRODUCT
    ==================================== */

    async function toggleAvailability(product) {

        if (updating) return;

        const available = product.available !== false;

        const message = available

            ? `Remove ${product.name} from the customer shop? You can restore it later.`

            : `Add ${product.name} back to the customer shop?`;


        if (!window.confirm(message)) {
            return;
        }


        setUpdating(product._id);

        try {

            await run(async () => {

                await api(

                    `/admin/products/${product._id}`,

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
       SWITCH PRODUCT PAGE
    ==================================== */

    function changePage(page) {

        setSearch("");

        setCategory("All");

        setFormOpen(false);

        setError("");

        T(page);

    }


    /* ====================================
       CHECK ADMIN ACCESS
    ==================================== */

    if (
        !admin ||
        !["Products", "Removed"].includes(tab)
    ) {
        return null;
    }


    /* ====================================
       PRODUCT INTERFACE
    ==================================== */

    return (

        <section className="admin-products-page">

            {/* PAGE HEADER */}

            <div className="admin-products-heading">

                <div>

                    <h1>Product management</h1>

                    <p>
                        Manage your products, prices and stock.
                    </p>

                </div>

                <button
                    type="button"
                    className="add-product-button"
                    onClick={openAddForm}
                >
                    + Add product
                </button>

            </div>


            {/* PRODUCT TABS */}

            <div className="product-management-tabs">

                <button
                    type="button"
                    className={
                        tab === "Products" ? "active" : ""
                    }
                    onClick={() => changePage("Products")}
                >

                    Available products

                    <span>{activeCount}</span>

                </button>

                <button
                    type="button"
                    className={
                        tab === "Removed" ? "active" : ""
                    }
                    onClick={() => changePage("Removed")}
                >

                    Removed products

                    <span>{removedCount}</span>

                </button>

            </div>


            {/* PRODUCT FORM MODAL */}

            {formOpen && tab === "Products" && (

                <div
                    className="product-modal-overlay"
                    onClick={closeForm}
                >

                    <section
                        className="product-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="product-modal-title"
                        onClick={event =>
                            event.stopPropagation()
                        }
                    >

                        <div className="product-modal-heading">

                            <div>

                                <h2 id="product-modal-title">

                                    {edit._id
                                        ? "Edit product"
                                        : "Add new product"}

                                </h2>

                                <p>
                                    Enter the product information.
                                </p>

                            </div>

                            <button
                                type="button"
                                className="product-modal-close"
                                aria-label="Close product form"
                                disabled={saving}
                                onClick={closeForm}
                            >
                                ×
                            </button>

                        </div>


                        <form
                            className="admin-product-form"
                            onSubmit={saveProduct}
                        >

                            {error && (

                                <div
                                    className="product-form-error"
                                    role="alert"
                                >
                                    {error}
                                </div>

                            )}


                            {/* PRODUCT NAME */}

                            <label>

                                Product name

                                <input
                                    type="text"
                                    placeholder="e.g. Pork Belly"
                                    value={edit.name ?? ""}
                                    onChange={event =>
                                        updateField(
                                            "name",
                                            event.target.value
                                        )
                                    }
                                    required
                                />

                            </label>


                            {/* CATEGORY */}

                            <label>

                                Category

                                <input
                                    type="text"
                                    list="product-categories"
                                    placeholder="e.g. Pork"
                                    value={edit.category ?? ""}
                                    onChange={event =>
                                        updateField(
                                            "category",
                                            event.target.value
                                        )
                                    }
                                    required
                                />

                                <datalist id="product-categories">

                                    {[...new Set(

                                        products
                                            .map(p => p.category)
                                            .filter(Boolean)

                                    )].map(item => (

                                        <option
                                            key={item}
                                            value={item}
                                        />

                                    ))}

                                </datalist>

                            </label>


                            {/* PRICE AND STOCK */}

                            <div className="product-form-row">

                                <label>

                                    Price (₱)

                                    <input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        placeholder="0.00"
                                        value={edit.price ?? ""}
                                        onChange={event =>
                                            updateField(
                                                "price",
                                                event.target.value
                                            )
                                        }
                                        required
                                    />

                                </label>

                                <label>

                                    Available stock

                                    <input
                                        type="number"
                                        min="0"
                                        step={
                                            edit.unit === "kg"
                                                ? "0.25"
                                                : "1"
                                        }
                                        placeholder="0"
                                        value={edit.stock ?? ""}
                                        onChange={event =>
                                            updateField(
                                                "stock",
                                                event.target.value
                                            )
                                        }
                                        required
                                    />

                                </label>

                            </div>


                            {/* PRODUCT UNIT */}

                            <label>

                                Selling unit

                                <select
                                    value={edit.unit || "kg"}
                                    onChange={event =>
                                        updateField(
                                            "unit",
                                            event.target.value
                                        )
                                    }
                                    required
                                >

                                    {units.map(unit => (

                                        <option
                                            key={unit.value}
                                            value={unit.value}
                                        >
                                            {unit.label}
                                        </option>

                                    ))}

                                </select>

                            </label>


                            {/* FORM BUTTONS */}

                            <div className="product-form-actions">

                                <button
                                    type="button"
                                    className="cancel-product-button"
                                    disabled={saving}
                                    onClick={closeForm}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="save-product-button"
                                    disabled={saving}
                                >

                                    {saving

                                        ? "Saving..."

                                        : edit._id

                                            ? "Save changes"

                                            : "Add product"}

                                </button>

                            </div>

                        </form>

                    </section>

                </div>

            )}


            {/* SEARCH AND FILTER */}

            <div className="admin-product-toolbar">

                <input
                    type="search"
                    placeholder="Search products..."
                    aria-label="Search products"
                    value={search}
                    onChange={event =>
                        setSearch(event.target.value)
                    }
                />

                <select
                    aria-label="Filter product category"
                    value={category}
                    onChange={event =>
                        setCategory(event.target.value)
                    }
                >

                    {categories.map(item => (

                        <option key={item}>
                            {item}
                        </option>

                    ))}

                </select>

            </div>


            {/* REMOVED PRODUCT INFORMATION */}

            {tab === "Removed" && (

                <div className="removed-product-info">

                    Removed products are hidden from customers.

                    Select Add back when the product
                    becomes available again.

                </div>

            )}


            {/* PRODUCT LIST */}

            <div className="admin-product-grid">

                {filteredProducts.map(product => {

                    const removed =
                        product.available === false;

                    const outOfStock =
                        Number(product.stock) <= 0;

                    return (

                        <article
                            className="admin-product-card"
                            key={product._id}
                        >

                            {/* PRODUCT IMAGE */}

                            <div className="admin-product-image">

                                {product.image ? (

                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        loading="lazy"
                                    />

                                ) : (

                                    <span>🥩</span>

                                )}

                                <span
                                    className={
                                        `admin-product-status ${
                                            removed
                                                ? "removed"
                                                : outOfStock
                                                    ? "out-of-stock"
                                                    : "available"
                                        }`
                                    }
                                >

                                    {removed

                                        ? "Removed"

                                        : outOfStock

                                            ? "Out of stock"

                                            : "Available"}

                                </span>

                            </div>


                            {/* PRODUCT INFORMATION */}

                            <div className="admin-product-content">

                                <small>{product.category}</small>

                                <h3>{product.name}</h3>

                                <div className="admin-product-price">

                                    <strong>

                                        {money(product.price)}

                                    </strong>

                                    <span>
                                        / {product.unit}
                                    </span>

                                </div>


                                {/* INVENTORY */}

                                <div className="admin-product-stock">

                                    <span>Available stock</span>

                                    <strong>

                                        {product.stock}
                                        {" "}
                                        {product.unit}

                                    </strong>

                                </div>


                                {/* PRODUCT ACTIONS */}

                                <div className="admin-product-actions">

                                    <button
                                        type="button"
                                        className="edit-product-button"
                                        disabled={updating !== null}
                                        onClick={() =>
                                            openEditForm(product)
                                        }
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className={
                                            removed

                                                ? "restore-product-button"

                                                : "remove-product-button"
                                        }
                                        disabled={updating !== null}
                                        onClick={() =>
                                            toggleAvailability(product)
                                        }
                                    >

                                        {updating === product._id

                                            ? "Updating..."

                                            : removed

                                                ? "+ Add back"

                                                : "Remove"}

                                    </button>

                                </div>

                            </div>

                        </article>

                    );

                })}

            </div>


            {/* EMPTY STATE */}

            {!filteredProducts.length && (

                <div className="admin-products-empty">

                    <span>📦</span>

                    <h3>

                        {search || category !== "All"

                            ? "No matching products"

                            : tab === "Removed"

                                ? "No removed products"

                                : "No products yet"}

                    </h3>

                    <p>

                        {tab === "Removed"

                            ? "Products you remove will appear here."

                            : "Add products to make them available to customers."}

                    </p>

                    {tab === "Products" && (

                        <button
                            type="button"
                            onClick={openAddForm}
                        >
                            + Add product
                        </button>

                    )}

                </div>

            )}

        </section>

    );

}