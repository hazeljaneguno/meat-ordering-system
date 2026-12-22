/* =========================================
   API CONFIGURATION
========================================= */

export const API_URL = (
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000"
).replace(/\/+$/, "");


/* =========================================
   SESSION MANAGEMENT
========================================= */

function loadSession() {
    try {
        return JSON.parse(
            localStorage.getItem("meat-session") || "null"
        );
    } catch {
        localStorage.removeItem("meat-session");
        return null;
    }
}

export let session = loadSession();

export function setSession(value) {
    session = value;

    if (value) {
        localStorage.setItem(
            "meat-session",
            JSON.stringify(value)
        );
    } else {
        localStorage.removeItem("meat-session");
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
    const endpoint = path.startsWith("/")
        ? path
        : `/${path}`;

    const headers = {
        "Content-Type": "application/json"
    };

    if (session?.token) {
        headers.Authorization = `Bearer ${session.token}`;
    }

    let response;

    try {
        response = await fetch(
            `${API_URL}/api${endpoint}`,
            {
                method,
                headers,
                body: body === undefined
                    ? undefined
                    : JSON.stringify(body)
            }
        );
    } catch {
        throw new Error(
            "Cannot connect to the server. Please try again."
        );
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            data?.error ||
            data?.message ||
            `Request failed (${response.status})`
        );
    }

    return data;
}