/* =========================================
   API CONFIGURATION
========================================= */

const configuredURL = (
    import.meta.env.VITE_API_URL || ""
).trim();

export const API_URL = (
    configuredURL ||
    (import.meta.env.DEV ? "http://localhost:5000" : "")
).replace(/\/+$/, "");


/* =========================================
   SESSION CONFIGURATION
========================================= */

const SESSION_KEY = "meat-session";

const REQUEST_TIMEOUT = 90000;


/* =========================================
   LOAD SAVED SESSION
========================================= */

function loadSession() {

    try {

        const stored = localStorage.getItem(SESSION_KEY);

        if (!stored) return null;

        const account = JSON.parse(stored);

        return account?.token ? account : null;

    } catch {

        return null;

    }

}


export let session = loadSession();


/* =========================================
   SAVE OR REMOVE SESSION
========================================= */

export function setSession(value) {

    session = value || null;

    try {

        if (session) {

            localStorage.setItem(
                SESSION_KEY,
                JSON.stringify(session)
            );

        } else {

            localStorage.removeItem(SESSION_KEY);

        }

    } catch {

        console.warn(
            "Browser storage unavailable. Using temporary session."
        );

    }

}


/* =========================================
   API REQUEST
========================================= */

export async function api(
    path,
    method = "GET",
    body
) {

    /* CHECK API CONFIGURATION */

    if (!API_URL) {

        throw new Error(
            "API URL is missing. Configure VITE_API_URL."
        );

    }


    /* FORMAT ENDPOINT */

    const endpoint = path.startsWith("/")
        ? path
        : `/${path}`;

    const url = `${API_URL}/api${endpoint}`;

    const requestMethod = method.toUpperCase();


    /* REQUEST HEADERS */

    const headers = {
        Accept: "application/json"
    };


    /* JSON REQUEST BODY */

    const hasBody =
        body !== undefined &&
        !["GET", "HEAD"].includes(requestMethod);

    if (hasBody) {

        headers["Content-Type"] = "application/json";

    }


    /* AUTHENTICATION ROUTES */

    const publicAuthRoutes = [
        "/login",
        "/register"
    ];

    const isAuthRequest =
        publicAuthRoutes.includes(endpoint);


    /* ATTACH AUTHENTICATION TOKEN */

    if (session?.token && !isAuthRequest) {

        headers.Authorization =
            `Bearer ${session.token}`;

    }


    /* REQUEST TIMEOUT */

    const controller = new AbortController();

    const timeout = setTimeout(() => {

        controller.abort();

    }, REQUEST_TIMEOUT);


    try {

        /* SEND REQUEST */

        const response = await fetch(url, {

            method: requestMethod,

            headers,

            signal: controller.signal,

            body: hasBody
                ? JSON.stringify(body)
                : undefined

        });


        /* HANDLE EMPTY RESPONSE */

        if (response.status === 204) {

            return null;

        }


        /* READ SERVER RESPONSE */

        const text = await response.text();

        let data = null;

        if (text) {

            try {

                data = JSON.parse(text);

            } catch {

                if (response.ok) {

                    throw new Error(
                        "The server returned an invalid response."
                    );

                }

            }

        }


        /* HANDLE SERVER ERRORS */

        if (!response.ok) {

            const message =
                data?.error ||
                data?.message ||
                `Request failed (${response.status})`;

            const error = new Error(message);

            error.status = response.status;

            throw error;

        }


        /* RETURN SUCCESSFUL RESPONSE */

        return data;


    } catch (error) {

        /* TIMEOUT ERROR */

        if (error.name === "AbortError") {

            throw new Error(
                "The server is taking too long to respond. Please try again."
            );

        }


        /* INTERNET CONNECTION */

        if (navigator.onLine === false) {

            throw new Error(
                "No internet connection. Please check your connection."
            );

        }


        /* NETWORK OR CORS ERROR */

        if (error instanceof TypeError) {

            throw new Error(
                "Cannot connect to the server. Check your internet connection or server configuration."
            );

        }


        /* OTHER ERRORS */

        throw error;


    } finally {

        clearTimeout(timeout);

    }

}