import React, { useState } from "react";

import {
    api,
    setSession
} from "../services/api";

import "../styles/auth.css";


export default function Login({
    U,
    tab,
    E,
    register,
    R,
    run
}) {

    const [loading, setLoading] = useState(false);

    const [showPassword, setShowPassword] = useState(false);


    /* ========================================
       FORM SUBMISSION
    ======================================== */

    async function handleSubmit(event) {

        event.preventDefault();

        if (loading) return;

        const formData = new FormData(
            event.currentTarget
        );

        const body = Object.fromEntries(formData);

        body.email = body.email.trim().toLowerCase();

        if (body.name) {
            body.name = body.name.trim();
        }

        setLoading(true);

        try {

            await run(async () => {

                if (register) {

                    await api(
                        "/register",
                        "POST",
                        body
                    );

                    R(false);

                    E("Account created. Please sign in.");

                } else {

                    const account = await api(
                        "/login",
                        "POST",
                        body
                    );

                    setSession(account);

                    U(account);

                }

            });

        } finally {

            setLoading(false);

        }

    }


    /* ========================================
       CHECK ACTIVE PAGE
    ======================================== */

    if (tab !== "Login") {
        return null;
    }


    /* ========================================
       LOGIN AND REGISTRATION DESIGN
    ======================================== */

    return (

        <div className="auth-container">

            <form
                className="auth-form"
                onSubmit={handleSubmit}
            >

                <div className="auth-heading">

                    <h1>Fresh Meat Shop</h1>

                    <h2>
                        {register
                            ? "Create account"
                            : "Welcome back"}
                    </h2>

                    <p>
                        {register
                            ? "Create an account to place your orders."
                            : "Sign in to continue to your account."}
                    </p>

                </div>


                {/* FULL NAME */}

                {register && (

                    <div className="auth-field">

                        <label htmlFor="auth-name">
                            Full name
                        </label>

                        <input
                            id="auth-name"
                            name="name"
                            type="text"
                            placeholder="Enter your full name"
                            autoComplete="name"
                            required
                        />

                    </div>

                )}


                {/* EMAIL */}

                <div className="auth-field">

                    <label htmlFor="auth-email">
                        Email address
                    </label>

                    <input
                        id="auth-email"
                        name="email"
                        type="email"
                        placeholder="Enter your email"
                        autoComplete="email"
                        required
                    />

                </div>


                {/* PASSWORD */}

                <div className="auth-field">

                    <label htmlFor="auth-password">
                        Password
                    </label>

                    <div className="password-field">

                        <input
                            id="auth-password"
                            name="password"
                            type={
                                showPassword
                                    ? "text"
                                    : "password"
                            }
                            placeholder="Enter your password"
                            autoComplete={
                                register
                                    ? "new-password"
                                    : "current-password"
                            }
                            minLength={register ? 8 : undefined}
                            required
                        />

                        <button
                            type="button"
                            className="password-toggle"
                            onClick={() =>
                                setShowPassword(previous => !previous)
                            }
                        >
                            {showPassword ? "Hide" : "Show"}
                        </button>

                    </div>

                </div>


                {/* SUBMIT BUTTON */}

                <button
                    type="submit"
                    className="auth-submit"
                    disabled={loading}
                >

                    {loading
                        ? "Please wait..."
                        : register
                            ? "Create account"
                            : "Sign in"}

                </button>


                {/* SWITCH LOGIN / REGISTER */}

                <div className="auth-switch">

                    <span>
                        {register
                            ? "Already have an account?"
                            : "Don't have an account?"}
                    </span>

                    <button
                        type="button"
                        disabled={loading}
                        onClick={() => {
                            R(!register);
                            setShowPassword(false);
                        }}
                    >
                        {register
                            ? "Sign in"
                            : "Register"}
                    </button>

                </div>

            </form>

        </div>

    );

}