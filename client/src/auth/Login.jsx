import React, { useState, useRef } from "react";

import { api } from "../services/api";

import "../styles/auth.css";


/* ========================================
   LOGIN COMPONENT
======================================== */

export default function Login({
    U,
    tab,
    E,
    register,
    R,
    run
}) {

    /* ====================================
       AUTHENTICATION STATE
    ==================================== */

    const [name, setName] = useState("");

    const [email, setEmail] = useState("");

    const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);

    const [showPassword, setShowPassword] = useState(false);

    const [error, setError] = useState("");

    const submitting = useRef(false);


    /* ====================================
       LOGIN AND REGISTRATION
    ==================================== */

    async function handleSubmit(event) {

        event.preventDefault();

        if (submitting.current) return;

        setError("");

        E("");


        /* VALIDATE EMAIL */

        const cleanEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {

            setError("Please enter a valid email address.");

            return;

        }


        /* VALIDATE PASSWORD */

        if (!password) {

            setError("Please enter your password.");

            return;

        }


        /* VALIDATE REGISTRATION */

        if (register) {

            if (!name.trim()) {

                setError("Please enter your full name.");

                return;

            }

            if (password.length < 8) {

                setError(
                    "Password must contain at least 8 characters."
                );

                return;

            }

        }


        submitting.current = true;

        setLoading(true);


        try {

            /* CREATE CUSTOMER ACCOUNT */

            if (register) {

                await api("/register", "POST", {

                    name: name.trim(),

                    email: cleanEmail,

                    password

                });

                setPassword("");

                setShowPassword(false);

                R(false);

                E("Account created. Please sign in.");

                return;

            }


            /* LOGIN ACCOUNT */

            const account = await api("/login", "POST", {

                email: cleanEmail,

                password

            });


            /* VALIDATE SERVER RESPONSE */

            if (!account || !account.token) {

                throw new Error(
                    "Invalid login response from the server."
                );

            }


            /* UPDATE APPLICATION SESSION */

            U(account);

            setPassword("");

            setShowPassword(false);


        } catch (error) {

            setError(
                error.message ||
                "Unable to sign in. Please try again."
            );

        } finally {

            submitting.current = false;

            setLoading(false);

        }

    }


    /* ====================================
       SWITCH LOGIN AND REGISTER
    ==================================== */

    function switchMode() {

        if (loading) return;

        setError("");

        E("");

        setPassword("");

        setShowPassword(false);

        R(!register);

    }


    /* ====================================
       CHECK ACTIVE PAGE
    ==================================== */

    if (tab !== "Login") {

        return null;

    }


    /* ====================================
       AUTHENTICATION INTERFACE
    ==================================== */

    return (

        <div className="auth-container">

            <form
                className="auth-form"
                onSubmit={handleSubmit}
            >

                {/* HEADER */}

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


                {/* ERROR MESSAGE */}

                {error && (

                    <div
                        className="auth-error"
                        role="alert"
                    >
                        {error}
                    </div>

                )}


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
                            autoCapitalize="words"
                            value={name}
                            disabled={loading}
                            onChange={event =>
                                setName(event.target.value)
                            }
                            required
                        />

                    </div>

                )}


                {/* EMAIL ADDRESS */}

                <div className="auth-field">

                    <label htmlFor="auth-email">
                        Email address
                    </label>

                    <input
                        id="auth-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        placeholder="Enter your email"
                        autoComplete="username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        value={email}
                        disabled={loading}
                        onChange={event =>
                            setEmail(event.target.value)
                        }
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
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            value={password}
                            disabled={loading}
                            onChange={event =>
                                setPassword(event.target.value)
                            }
                            minLength={
                                register ? 8 : undefined
                            }
                            required
                        />

                        <button
                            type="button"
                            className="password-toggle"
                            aria-label={
                                showPassword
                                    ? "Hide password"
                                    : "Show password"
                            }
                            aria-pressed={showPassword}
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
                    aria-busy={loading}
                >

                    {loading ? (

                        <>

                            <span className="auth-spinner" />

                            {register
                                ? "Creating account..."
                                : "Signing in..."}

                        </>

                    ) : (

                        register
                            ? "Create account"
                            : "Sign in"

                    )}

                </button>


                {/* SWITCH ACCOUNT MODE */}

                <div className="auth-switch">

                    <span>

                        {register
                            ? "Already have an account?"
                            : "Don't have an account?"}

                    </span>

                    <button
                        type="button"
                        disabled={loading}
                        onClick={switchMode}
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