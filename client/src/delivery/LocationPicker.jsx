
import React, {
    useState,
    useEffect,
    useRef
} from "react";

import Map from "./Map";

import "../styles/tracking.css";


/* =========================================
   VALIDATE LOCATION
========================================= */

function validLocation(point) {

    return (

        Number.isFinite(point?.latitude) &&

        Number.isFinite(point?.longitude) &&

        Math.abs(point.latitude) <= 85 &&

        Math.abs(point.longitude) <= 180

    );

}


/* =========================================
   LOCATION PICKER
========================================= */

export default function LocationPicker({

    value,
    onChange,
    disabled = false

}) {

    const [error, setError] = useState("");

    const [loading, setLoading] = useState(false);

    const mounted = useRef(true);

    const disabledRef = useRef(disabled);


    useEffect(() => {

        disabledRef.current = disabled;

    }, [disabled]);


    useEffect(() => {

        mounted.current = true;

        return () => {

            mounted.current = false;

        };

    }, []);


    /* =====================================
       SELECT LOCATION FROM MAP
    ===================================== */

    function selectLocation(location) {

        if (disabled || loading) return;

        if (!validLocation(location)) {

            setError("Invalid delivery location.");

            return;

        }

        setError("");

        onChange?.(location);

    }


    /* =====================================
       USE CURRENT GPS LOCATION
    ===================================== */

    function useCurrentLocation() {

        if (disabled || loading) return;

        setError("");


        /* CHECK GPS SUPPORT */

        if (!navigator.geolocation) {

            setError(
                "GPS is unavailable on this device."
            );

            return;

        }


        /* CHECK SECURE CONNECTION */

        if (!window.isSecureContext) {

            setError(
                "Location access requires HTTPS or localhost."
            );

            return;

        }

        setLoading(true);


        /* REQUEST GPS LOCATION */

        navigator.geolocation.getCurrentPosition(

            position => {

                if (!mounted.current) return;

                setLoading(false);

                if (disabledRef.current) return;

                const location = {

                    latitude:
                        position.coords.latitude,

                    longitude:
                        position.coords.longitude

                };

                if (!validLocation(location)) {

                    setError(
                        "Unable to determine a valid location."
                    );

                    return;

                }

                onChange?.(location);

            },

            error => {

                if (!mounted.current) return;

                setLoading(false);

                switch (error.code) {

                    case 1:

                        setError(
                            "Location permission denied. Allow location access in your browser settings."
                        );

                        break;

                    case 2:

                        setError(
                            "Your current location is unavailable."
                        );

                        break;

                    case 3:

                        setError(
                            "Location request timed out. Please try again."
                        );

                        break;

                    default:

                        setError(
                            error.message ||
                            "Unable to get your location."
                        );

                }

            },

            {

                enableHighAccuracy: true,

                maximumAge: 0,

                timeout: 20000

            }

        );

    }


    /* =====================================
       LOCATION PICKER INTERFACE
    ===================================== */

    return (

        <section className="location-picker">

            <h4>Delivery location</h4>

            <p>

                Tap the map to place your house pin.
                Drag the map to move around.

            </p>


            {/* INTERACTIVE MAP */}

            <Map

                location={value}

                onSelect={

                    disabled || loading

                        ? undefined

                        : selectLocation

                }

            />


            {/* CURRENT LOCATION BUTTON */}

            <button

                type="button"

                className="location-gps-button"

                disabled={disabled || loading}

                onClick={useCurrentLocation}

            >

                {loading

                    ? "Getting your location..."

                    : "◎ Use my current location"

                }

            </button>


            {/* SELECTED LOCATION */}

            {validLocation(value) ? (

                <div className="location-selected">

                    <strong>

                        ✓ Delivery location selected

                    </strong>

                    <small>

                        Latitude:{" "}

                        {value.latitude.toFixed(5)}

                    </small>

                    <small>

                        Longitude:{" "}

                        {value.longitude.toFixed(5)}

                    </small>

                    <small>

                        Make sure the pin points to
                        your exact delivery address.

                    </small>

                </div>

            ) : (

                <small className="location-hint">

                    No location selected yet.

                </small>

            )}


            {/* ERROR MESSAGE */}

            {error && (

                <p

                    className="tracking-error"

                    role="alert"

                >

                    {error}

                </p>

            )}

        </section>

    );

}
