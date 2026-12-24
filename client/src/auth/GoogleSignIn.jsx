import React, { useEffect, useRef } from "react";

let scriptPromise;
let initializedClientId;
let activeHandler;

function loadGoogle() {
    if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
    if (!scriptPromise) {
        scriptPromise = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://accounts.google.com/gsi/client";
            script.async = true;
            script.onload = () => {
                if (window.google?.accounts?.id) resolve(window.google.accounts.id);
                else reject(new Error("Google Sign-In unavailable."));
            };
            script.onerror = () => { script.remove(); reject(new Error("Unable to load Google Sign-In.")); };
            document.head.appendChild(script);
        }).catch(error => { scriptPromise = undefined; throw error; });
    }
    return scriptPromise;
}

export default function GoogleSignIn({ clientId, onSuccess, onError }) {
    const container = useRef(null);
    const callbacks = useRef({ onSuccess, onError });
    callbacks.current = { onSuccess, onError };
    useEffect(() => {
        let cancelled = false;
        const handler = response => callbacks.current.onSuccess(response);
        loadGoogle().then(google => {
            if (cancelled || !container.current) return;
            if (initializedClientId && initializedClientId !== clientId) {
                throw new Error("Google client ID changed. Reload the page.");
            }
            activeHandler = handler;
            if (!initializedClientId) {
                google.initialize({ client_id: clientId, callback: response => activeHandler?.(response) });
                initializedClientId = clientId;
            }
            container.current.replaceChildren();
            google.renderButton(container.current, {
                theme: "outline", size: "large", shape: "rectangular",
                text: "continue_with", logo_alignment: "left"
            });
        }).catch(error => { if (!cancelled) callbacks.current.onError(error); });
        return () => {
            cancelled = true;
            if (activeHandler === handler) activeHandler = undefined;
        };
    }, [clientId]);
    return <div ref={container} />;
}
