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

const PUBLIC_AUTH_ROUTES = [
    "/login",
    "/register",
    "/google"
];


/* =========================================
   LOAD SAVED SESSION
========================================= */

function loadSession() {

    try {

        const stored = localStorage.getItem(
            SESSION_KEY
        );

        if (!stored) return null;

        const account = JSON.parse(stored);

        return typeof account?.token === "string" &&
            account.token.trim()
                ? account
                : null;

    } catch {

        return null;

    }

}


export let session = loadSession();


/* =========================================
   SAVE OR REMOVE SESSION
========================================= */

export function setSession(value) {

    session =
        typeof value?.token === "string" &&
        value.token.trim()
            ? value
            : null;

    try {

        if (session) {

            localStorage.setItem(
                SESSION_KEY,
                JSON.stringify(session)
            );

        } else {

            localStorage.removeItem(
                SESSION_KEY
            );

        }

    } catch {

        console.warn(
            "Browser storage unavailable. Using temporary session."
        );

    }

}


/* =========================================
   SYNCHRONIZE SESSION BETWEEN BROWSER TABS
========================================= */

window.addEventListener("storage", event => {

    if (
        event.key === SESSION_KEY ||
        event.key === null
    ) {

        session = loadSession();

        window.dispatchEvent(
            new Event("meat-session-changed")
        );

    }

});


/* =========================================
   HANDLE EXPIRED SESSION
========================================= */

function expireSession() {

    setSession(null);

    window.dispatchEvent(
        new Event("meat-session-expired")
    );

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

    const route = endpoint
        .split("?")[0]
        .replace(/\/+$/, "");


    /* REQUEST HEADERS */

    const headers = {

        Accept: "application/json"

    };


    /* JSON REQUEST BODY */

    const hasBody =
        body !== undefined &&
        !["GET", "HEAD"].includes(requestMethod);

    if (hasBody) {

        headers["Content-Type"] =
            "application/json";

    }


    /* PUBLIC AUTHENTICATION ROUTES */

    const isAuthRequest =
        PUBLIC_AUTH_ROUTES.includes(route);


    /* CAPTURE CURRENT TOKEN */

    const requestToken = session?.token;


    /* ATTACH AUTHENTICATION TOKEN */

    if (requestToken && !isAuthRequest) {

        headers.Authorization =
            `Bearer ${requestToken}`;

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


        /* =================================
           HANDLE UNAUTHORIZED REQUEST
        ================================= */

        if (response.status === 401) {

            console.warn(
                "Unauthorized API request:",
                requestMethod,
                route
            );


            /* LOGIN OR GOOGLE AUTH ERROR */

            if (isAuthRequest) {

                const error = new Error(

                    data?.error ||
                    data?.message ||
                    "Invalid login credentials."

                );

                error.status = 401;

                throw error;

            }


            /* EXPIRED OR INVALID SESSION */

            if (
                requestToken &&
                session?.token === requestToken
            ) {

                expireSession();

            }

            const error = new Error(

                "Please sign in again to continue."

            );

            error.status = 401;

            throw error;

        }


        /* =================================
           HANDLE FORBIDDEN REQUEST
        ================================= */

        if (response.status === 403) {

            const error = new Error(

                data?.error ||
                data?.message ||
                "You do not have permission to perform this action."

            );

            error.status = 403;

            throw error;

        }


        /* HANDLE OTHER SERVER ERRORS */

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

        /* PRESERVE SERVER ERRORS */

        if (error.status) {

            throw error;

        }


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