import React, { useState, useMemo } from "react";

import { money } from "../utils/constants";

import "../styles/shop.css";


/* ========================================
   FORMAT DELIVERY TIME
======================================== */

function formatTime(value) {

    if (!value) return "";

    const [hour, minute] = value.split(":").map(Number);

    if (!Number.isFinite(hour) ||
        !Number.isFinite(minute)) {
        return value;
    }

    return `${hour % 12 || 12}:${String(minute)
        .padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;

}


/* ========================================
   SHOP COMPONENT
======================================== */

export default function Shop({

    tab,
    T,
    products = [],
    schedules = [],
    cart = {},
    C,
    E

}) {

    /* ====================================
       SHOP STATE
    ==================================== */

    const [search, setSearch] = useState("");

    const [category, setCategory] = useState("All");

    const [quantities, setQuantities] = useState({});


    /* ====================================
       AVAILABLE PRODUCTS
    ==================================== */

    const availableProducts = useMemo(() => {

        return products.filter(product =>

            product.available !== false &&

            Number(product.stock) > 0

        );

    }, [products]);


    /* ====================================
       PRODUCT CATEGORIES
    ==================================== */

    const categories = useMemo(() => {

        return [

            "All",

            ...new Set(
                availableProducts
                    .map(product => product.category)
                    .filter(Boolean)
            )

        ];

    }, [availableProducts]);


    /* ====================================
       SEARCH AND FILTER
    ==================================== */

    const filteredProducts = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        return availableProducts.filter(product => {

            const matchesCategory =

                category === "All" ||

                product.category === category;


            const matchesSearch = [

                product.name,
                product.category,
                product.description

            ].some(value =>

                String(value || "")
                    .toLowerCase()
                    .includes(keyword)

            );

            return matchesCategory && matchesSearch;

        });

    }, [availableProducts, category, search]);


    /* ====================================
       AVAILABLE DELIVERY LOCATIONS
    ==================================== */

    const availableSchedules = schedules.filter(

        schedule => schedule.available !== false

    );


    /* ====================================
       PRODUCT QUANTITY INCREMENT
    ==================================== */

    function getStep(product) {

        return product.unit === "kg"
            ? 0.25
            : 1;

    }


    /* ====================================
       REMAINING STOCK
    ==================================== */

    function getRemainingStock(product) {

        const step = getStep(product);

        const remaining = Math.max(

            0,

            Number(product.stock) -
            Number(cart[product._id] || 0)

        );

        return Math.floor(remaining / step) * step;

    }


    /* ====================================
       GET SELECTED QUANTITY
    ==================================== */

    function getQuantity(product) {

        const step = getStep(product);

        const remaining = getRemainingStock(product);

        const selected = quantities[product._id] ?? step;

        return Math.min(

            remaining,

            Math.max(step, selected)

        );

    }


    /* ====================================
       CHANGE PRODUCT QUANTITY
    ==================================== */

    function changeQuantity(product, value) {

        const step = getStep(product);

        const remaining = getRemainingStock(product);

        const number = Number(value);

        if (!Number.isFinite(number)) return;

        const quantity = Math.min(

            remaining,

            Math.max(
                step,
                Math.round(number / step) * step
            )

        );

        setQuantities(previous => ({

            ...previous,

            [product._id]: quantity

        }));

    }


    /* ====================================
       ADD PRODUCT TO CART
    ==================================== */

    function addToCart(product) {

        const quantity = getQuantity(product);

        const step = getStep(product);

        if (
            product.available === false ||
            quantity < step
        ) {
            return;
        }

        C(previous => {

            const current = Number(
                previous[product._id] || 0
            );

            const maximum = Math.floor(
                Number(product.stock) / step
            ) * step;

            const nextQuantity = Math.min(

                maximum,

                current + quantity

            );

            return {

                ...previous,

                [product._id]: nextQuantity

            };

        });

        setQuantities(previous => ({

            ...previous,

            [product._id]: step

        }));

        E?.(`${product.name} added to cart.`);

    }


    /* ====================================
       CHECK ACTIVE PAGE
    ==================================== */

    if (tab !== "Shop") {
        return null;
    }


    /* ====================================
       SHOP INTERFACE
    ==================================== */

    return (

        <section className="shop-page">

            {/* SHOP BANNER */}

            <section className="shop-hero">

                <div className="shop-hero-content">

                    <span className="shop-hero-label">

                        FRESH MEAT · WEEKLY DELIVERY

                    </span>

                    <h1>
                        Fresh cuts, delivered to your door.
                    </h1>

                    <p>
                        Order your favorite meat products
                        and receive them at your house
                        every Sunday.
                    </p>

                    <button
                        type="button"
                        className="shop-browse-button"
                        onClick={() =>

                            document
                                .getElementById("shop-products")
                                ?.scrollIntoView({
                                    behavior: "smooth"
                                })

                        }
                    >
                        Browse products
                    </button>

                </div>

                <div
                    className="shop-hero-icon"
                    aria-hidden="true"
                >
                    🥩
                </div>

            </section>


            {/* DELIVERY SCHEDULES */}

            <section className="shop-delivery">

                <div className="shop-delivery-heading">

                    <h2>Sunday delivery schedule</h2>

                    <p>
                        House-to-house delivery
                    </p>

                </div>

                <div className="shop-delivery-grid">

                    {availableSchedules.map(schedule => (

                        <article
                            className="shop-delivery-card"
                            key={schedule._id}
                        >

                            <div className="delivery-location-icon">
                                📍
                            </div>

                            <div>

                                <h3>{schedule.name}</h3>

                                <p>Every Sunday</p>

                                <strong>

                                    {formatTime(schedule.start)}

                                    {" – "}

                                    {formatTime(schedule.end)}

                                </strong>

                            </div>

                        </article>

                    ))}

                    {!availableSchedules.length && (

                        <p>
                            No delivery locations are
                            currently available.
                        </p>

                    )}

                </div>

            </section>


            {/* PRODUCTS SECTION */}

            <section
                className="shop-products"
                id="shop-products"
            >

                <div className="shop-products-heading">

                    <div>

                        <h2>Available products</h2>

                        <p>
                            Choose your preferred meat products.
                        </p>

                    </div>

                    <span>
                        {filteredProducts.length} products
                    </span>

                </div>


                {/* PRODUCT SEARCH */}

                <div className="shop-search">

                    <input
                        type="search"
                        placeholder="Search products..."
                        aria-label="Search products"
                        value={search}
                        onChange={event =>
                            setSearch(event.target.value)
                        }
                    />

                </div>


                {/* PRODUCT CATEGORIES */}

                <div className="shop-categories">

                    {categories.map(item => (

                        <button
                            type="button"
                            key={item}
                            className={
                                category === item
                                    ? "active"
                                    : ""
                            }
                            onClick={() => setCategory(item)}
                        >

                            {item}

                        </button>

                    ))}

                </div>


                {/* PRODUCT GRID */}

                <div className="shop-product-grid">

                    {filteredProducts.map(product => {

                        const quantity = getQuantity(product);

                        const step = getStep(product);

                        const remaining =
                            getRemainingStock(product);

                        const amount =
                            Number(product.price) * quantity;

                        const inCart =
                            Number(cart[product._id] || 0);


                        return (

                            <article
                                className="shop-product-card"
                                key={product._id}
                            >

                                {/* PRODUCT IMAGE */}

                                <div className="shop-product-image">

                                    {product.image ? (

                                        <img
                                            src={product.image}
                                            alt={product.name}
                                            loading="lazy"
                                        />

                                    ) : (

                                        <span>🥩</span>

                                    )}

                                    <span className="shop-stock-label">
                                        Available
                                    </span>

                                </div>


                                {/* PRODUCT DETAILS */}

                                <div className="shop-product-content">

                                    <small className="shop-product-category">

                                        {product.category}

                                    </small>

                                    <h3>{product.name}</h3>

                                    {product.description && (

                                        <p className="shop-product-description">

                                            {product.description}

                                        </p>

                                    )}


                                    {/* PRODUCT PRICE */}

                                    <div className="shop-product-price">

                                        <strong>

                                            {money(product.price)}

                                        </strong>

                                        <span>
                                            / {product.unit}
                                        </span>

                                    </div>


                                    {/* STOCK */}

                                    <small className="shop-product-stock">

                                        {product.stock}
                                        {" "}
                                        {product.unit} available

                                    </small>


                                    {/* QUANTITY SELECTION */}

                                    <div className="shop-quantity">

                                        <button
                                            type="button"
                                            aria-label={`Decrease ${product.name} quantity`}
                                            disabled={quantity <= step}
                                            onClick={() =>

                                                changeQuantity(
                                                    product,
                                                    quantity - step
                                                )

                                            }
                                        >
                                            −
                                        </button>

                                        <input
                                            type="number"
                                            aria-label={`${product.name} quantity`}
                                            min={remaining >= step ? step : 0}
                                            max={remaining}
                                            step={step}
                                            value={quantity}
                                            disabled={remaining < step}
                                            onChange={event => {

                                                if (event.target.value !== "") {

                                                    changeQuantity(
                                                        product,
                                                        event.target.value
                                                    );

                                                }

                                            }}
                                        />

                                        <button
                                            type="button"
                                            aria-label={`Increase ${product.name} quantity`}
                                            disabled={
                                                quantity + step > remaining
                                            }
                                            onClick={() =>

                                                changeQuantity(
                                                    product,
                                                    quantity + step
                                                )

                                            }
                                        >
                                            +
                                        </button>

                                        <span>{product.unit}</span>

                                    </div>


                                    {/* SELECTED AMOUNT */}

                                    <div className="shop-item-amount">

                                        <span>Item amount</span>

                                        <strong>
                                            {money(amount)}
                                        </strong>

                                    </div>


                                    {/* ADD TO CART */}

                                    <button
                                        type="button"
                                        className="shop-add-button"
                                        disabled={remaining < step}
                                        onClick={() =>
                                            addToCart(product)
                                        }
                                    >

                                        {remaining < step

                                            ? "Stock limit reached"

                                            : "Add to cart"}

                                    </button>


                                    {/* ALREADY IN CART */}

                                    {inCart > 0 && (

                                        <button
                                            type="button"
                                            className="shop-in-cart"
                                            onClick={() => T?.("Cart")}
                                        >

                                            {inCart}
                                            {" "}
                                            {product.unit} in your cart

                                        </button>

                                    )}

                                </div>

                            </article>

                        );

                    })}

                </div>


                {/* EMPTY PRODUCTS */}

                {!filteredProducts.length && (

                    <div className="shop-empty">

                        <span>🛒</span>

                        <h3>

                            {search || category !== "All"

                                ? "No matching products"

                                : "No products available yet"}

                        </h3>

                        <p>

                            {search || category !== "All"

                                ? "Try another search or category."

                                : "Please check again when new products become available."}

                        </p>

                        {(search || category !== "All") && (

                            <button
                                type="button"
                                onClick={() => {

                                    setSearch("");

                                    setCategory("All");

                                }}
                            >
                                View all products
                            </button>

                        )}

                    </div>

                )}

            </section>

        </section>

    );

}