import React from "react";

import "../styles/legal.css";

export default function Footer() {

    return (

        <footer className="shop-footer">

            <h3>Fresh Meat Shop</h3>

            <p>Fresh meat · Sunday deliveries</p>

            <div className="footer-links">

                <a href="/">Home</a>

                <a href="/privacy">
                    Privacy Policy
                </a>

                <a href="/terms">
                    Terms of Service
                </a>

            </div>

            <small>
                © {new Date().getFullYear()} Fresh Meat Shop.
                All rights reserved.
            </small>

        </footer>

    );

}