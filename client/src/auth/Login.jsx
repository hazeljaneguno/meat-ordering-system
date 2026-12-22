import React, { useState, useRef } from "react";

import {
    GoogleOAuthProvider,
    GoogleLogin
} from "@react-oauth/google";

import {
    api,
    setSession
} from "../services/api";

import "../styles/auth.css";


/* ========================================
   GOOGLE CONFIGURATION
======================================== */

const GOOGLE_CLIENT_ID = (
    import.meta.env.VITE_GOOGLE_CLIENT_ID || ""
).trim();


/* ========================================
   LOGIN COMPONENT
======================================== */

export default function Login({

    U,
    tab,
    E,
    register,
    R

}) {

    const [name, setName] = useState("");

    const [email, setEmail] = useState("");

    const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);

    const [showPassword, setShowPassword] =
        useState(false);

    const [error, setError] = useState("");

    const submitting = useRef(false);


    /* =====================================
       SAVE ACCOUNT SESSION
    ===================================== */

    function loginSuccess(account) {

        if (!account?.token) {

            throw new Error(
                "Invalid login response from server"
            );

        }

        setSession(account);

        U(account);

        setPassword("");

        setShowPassword(false);

    }


    /* =====================================
       NORMAL LOGIN AND REGISTRATION
    ===================================== */

    async function handleSubmit(event) {

        event.preventDefault();

        if (submitting.current) return;

        setError("");

        E("");

        const cleanEmail =
            email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {

            setError("Enter a valid email address.");

            return;

        }

        if (!password) {

            setError("Enter your password.");

            return;

        }

        if (register && !name.trim()) {

            setError("Enter your full name.");

            return;

        }

        if (register && password.length < 8) {

            setError(
                "Password must contain at least 8 characters."
            );

            return;

        }

        submitting.current = true;

        setLoading(true);

        try {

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

            const account = await api(

                "/login",

                "POST",

                {
                    email: cleanEmail,
                    password
                }

            );

            loginSuccess(account);

        } catch (error) {

            setError(
                error.message || "Unable to sign in."
            );

        } finally {

            submitting.current = false;

            setLoading(false);

        }

    }


    /* =====================================
       GOOGLE LOGIN
    ===================================== */

    async function handleGoogle(response) {

        if (submitting.current) return;

        if (!response?.credential) {

            setError("Google authentication failed.");

            return;

        }

        submitting.current = true;

        setLoading(true);

        setError("");

        E("");

        try {

            const account = await api(

                "/google",

                "POST",

                {
                    credential: response.credential
                }

            );

            loginSuccess(account);

        } catch (error) {

            setError(
                error.message ||
                "Unable to sign in with Google."
            );

        } finally {

            submitting.current = false;

            setLoading(false);

        }

    }


    /* =====================================
       SWITCH LOGIN MODE
    ===================================== */

    function switchMode() {

        if (loading) return;

        setError("");

        E("");

        setPassword("");

        setShowPassword(false);

        R(!register);

    }


    /* =====================================
       ACTIVE PAGE
    ===================================== */

    if (tab !== "Login") return null;


    /* =====================================
       LOGIN INTERFACE
    ===================================== */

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


                {/* ERROR */}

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
                            type="text"
                            autoComplete="name"
                            placeholder="Enter your full name"
                            value={name}
                            disabled={loading}
                            onChange={e =>
                                setName(e.target.value)
                            }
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
                        type="email"
                        inputMode="email"
                        autoComplete="username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        placeholder="Enter your email"
                        value={email}
                        disabled={loading}
                        onChange={e =>
                            setEmail(e.target.value)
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
                            type={
                                showPassword
                                    ? "text"
                                    : "password"
                            }
                            autoComplete={
                                register
                                    ? "new-password"
                                    : "current-password"
                            }
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            placeholder="Enter your password"
                            value={password}
                            disabled={loading}
                            minLength={
                                register ? 8 : undefined
                            }
                            onChange={e =>
                                setPassword(e.target.value)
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
                                setShowPassword(v => !v)
                            }
                        >

                            {showPassword
                                ? "Hide"
                                : "Show"}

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

                            Please wait...

                        </>

                    ) : (

                        register
                            ? "Create account"
                            : "Sign in"

                    )}

                </button>


                {/* GOOGLE SIGN-IN */}

                {GOOGLE_CLIENT_ID && (

                    <>

                        <div className="auth-divider">

                            <span />

                            <small>or</small>

                            <span />

                        </div>

                        <div
                            className="google-auth-container"
                            aria-busy={loading}
                        >

                            {!loading && (

                                <GoogleOAuthProvider
                                    clientId={GOOGLE_CLIENT_ID}
                                >

                                    <GoogleLogin
                                        onSuccess={handleGoogle}
                                        onError={() =>
                                            setError(
                                                "Google Sign-In failed. Please try again."
                                            )
                                        }
                                        theme="outline"
                                        size="large"
                                        shape="rectangular"
                                        text="continue_with"
                                        logo_alignment="left"
                                        useOneTap={false}
                                    />

                                </GoogleOAuthProvider>

                            )}

                        </div>

                    </>

                )}


                {/* SWITCH LOGIN MODE */}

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