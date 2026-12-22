import React from "react";

import "../styles/legal.css";


/* ========================================
   WEBSITE FOOTER
======================================== */

export default function Footer() {

    const pathname =
        window.location.pathname.replace(/\/+$/, "") || "/";

    const links = [

        {
            name: "Home",
            path: "/"
        },

        {
            name: "Privacy Policy",
            path: "/privacy"
        },

        {
            name: "Terms of Service",
            path: "/terms"
        }

    ];


    return (

        <footer className="shop-footer">

            <div className="footer-brand">

                <h3>Fresh Meat Shop</h3>

                <p>Fresh meat · Sunday deliveries</p>

            </div>


            {/* WEBSITE LINKS */}

            <div
                className="footer-links"
                aria-label="Footer navigation"
            >

                {links.map(link => (

                    <a
                        key={link.path}
                        href={link.path}
                        className={
                            pathname === link.path
                                ? "active"
                                : ""
                        }
                        aria-current={
                            pathname === link.path
                                ? "page"
                                : undefined
                        }
                    >

                        {link.name}

                    </a>

                ))}

            </div>


            {/* COPYRIGHT */}

            <div className="footer-bottom">

                <small>

                    © {new Date().getFullYear()} Fresh Meat Shop.
                    All rights reserved.

                </small>

            </div>

        </footer>

    );

}