
import React, {

    useState,
    useEffect,
    useRef

} from "react";


/* =========================================
   MAP CONFIGURATION
========================================= */

const TILE_SIZE = 256;

const MIN_ZOOM = 3;

const MAX_ZOOM = 18;

const MAX_LATITUDE = 85.05112878;

const DEFAULT_LOCATION = {

    latitude: 12.75,

    longitude: 121.48

};


/* =========================================
   VALIDATE COORDINATES
========================================= */

function valid(point) {

    return (

        Number.isFinite(point?.latitude) &&

        Number.isFinite(point?.longitude) &&

        Math.abs(point.latitude) <= MAX_LATITUDE &&

        Math.abs(point.longitude) <= 180

    );

}


/* =========================================
   PROJECT GPS COORDINATES
========================================= */

function project(point, zoom) {

    const n = TILE_SIZE * 2 ** zoom;

    const latitude = Math.max(

        -MAX_LATITUDE,

        Math.min(
            MAX_LATITUDE,
            point.latitude
        )

    );

    const radians =
        latitude * Math.PI / 180;

    return [

        (point.longitude + 180) / 360 * n,

        (

            1 -

            Math.asinh(
                Math.tan(radians)
            ) / Math.PI

        ) / 2 * n

    ];

}


/* =========================================
   CONVERT MAP POSITION TO GPS
========================================= */

function unproject(x, y, zoom) {

    const n = TILE_SIZE * 2 ** zoom;

    return {

        longitude:

            ((x / n * 360) % 360 + 540)
            % 360 - 180,

        latitude:

            Math.atan(

                Math.sinh(

                    Math.PI * (

                        1 -

                        2 * Math.max(

                            0,

                            Math.min(n, y)

                        ) / n

                    )

                )

            ) * 180 / Math.PI

    };

}


/* =========================================
   FIT RIDER AND CUSTOMER LOCATION
========================================= */

function getFit(a, b, width, height) {

    let zoom = MAX_ZOOM;

    while (zoom > MIN_ZOOM) {

        const first = project(a, zoom);

        const second = project(b, zoom);

        if (

            Math.abs(first[0] - second[0])
                < width * 0.7 &&

            Math.abs(first[1] - second[1])
                < height * 0.7

        ) {

            break;

        }

        zoom--;

    }

    const first = project(a, zoom);

    const second = project(b, zoom);

    const center = unproject(

        (first[0] + second[0]) / 2,

        (first[1] + second[1]) / 2,

        zoom

    );

    return {

        center,

        zoom

    };

}


/* =========================================
   MAP COMPONENT
========================================= */

export default function Map({

    location,

    rider,

    onSelect,

    route,

    isMoving = false

}) {


    /* =====================================
       MAP STATES
    ===================================== */

    const [center, setCenter] = useState(

        valid(location)

            ? location

            : valid(rider)

                ? rider

                : DEFAULT_LOCATION

    );

    const [zoom, setZoom] = useState(14);

    const [bounds, setBounds] = useState([

        320,

        260

    ]);


    /* =====================================
       MAP REFERENCES
    ===================================== */

    const ref = useRef(null);

    const drag = useRef(null);

    const initialFit = useRef(false);


    /* =====================================
       RESPONSIVE MAP SIZE
    ===================================== */

    useEffect(() => {

        const element = ref.current;

        if (!element) return;

        function resize() {

            setBounds([

                element.clientWidth,

                element.clientHeight

            ]);

        }

        resize();

        if (
            typeof ResizeObserver === "undefined"
        ) {

            window.addEventListener(
                "resize",
                resize
            );

            return () => {

                window.removeEventListener(
                    "resize",
                    resize
                );

            };

        }

        const observer = new ResizeObserver(
            resize
        );

        observer.observe(element);

        return () => observer.disconnect();

    }, []);


    /* =====================================
       CENTER CUSTOMER LOCATION
    ===================================== */

    useEffect(() => {

        if (valid(location)) {

            setCenter(location);

            initialFit.current = false;

        }

    }, [

        location?.latitude,

        location?.longitude

    ]);


    /* =====================================
       INITIAL RIDER MAP FIT
    ===================================== */

    useEffect(() => {

        if (!valid(rider)) return;

        if (initialFit.current) return;

        if (valid(location)) {

            const result = getFit(

                rider,

                location,

                bounds[0],

                bounds[1]

            );

            setCenter(result.center);

            setZoom(result.zoom);

        } else {

            setCenter(rider);

        }

        initialFit.current = true;

    }, [

        rider?.latitude,

        rider?.longitude,

        location?.latitude,

        location?.longitude,

        bounds[0],

        bounds[1]

    ]);


    /* =====================================
       MAP POSITION
    ===================================== */

    const [cx, cy] = project(

        center,

        zoom

    );

    const [width, height] = bounds;

    const left = cx - width / 2;

    const top = cy - height / 2;

    const tileCount = 2 ** zoom;


    /* =====================================
       GENERATE OPENSTREETMAP TILES
    ===================================== */

    const tiles = [];

    for (

        let x = Math.floor(left / TILE_SIZE);

        x <= Math.floor(
            (left + width) / TILE_SIZE
        );

        x++

    ) {

        for (

            let y = Math.floor(top / TILE_SIZE);

            y <= Math.floor(
                (top + height) / TILE_SIZE
            );

            y++

        ) {

            if (y < 0 || y >= tileCount) {

                continue;

            }

            const tileX =

                ((x % tileCount) + tileCount)
                % tileCount;

            tiles.push(

                <img

                    key={`${zoom}-${x}-${y}`}

                    draggable={false}

                    alt=""

                    src={

                        `https://tile.openstreetmap.org/` +

                        `${zoom}/${tileX}/${y}.png`

                    }

                    style={{

                        left:
                            x * TILE_SIZE - left,

                        top:
                            y * TILE_SIZE - top

                    }}

                />

            );

        }

    }


    /* =====================================
       MAP MARKERS
    ===================================== */

    function marker(point, label, type) {

        if (!valid(point)) return null;

        const [x, y] = project(

            point,

            zoom

        );


        /* CONTINUOUS RIDER GLOW */

        const moving =

            type === "rider" &&

            isMoving;


        return (

            <span

                key={`marker-${type}`}

                className={

                    `map-marker ${type}` +

                    (moving ? " is-moving" : "")

                }

                style={{

                    left: x - left,

                    top: y - top

                }}

                title={label}

                aria-label={label}

            >

                {type === "rider"

                    ? "🛵"

                    : "⌂"

                }

            </span>

        );

    }


    /* =====================================
       POINTER DOWN
    ===================================== */

    function down(event) {

        if (event.button !== 0) return;

        if (drag.current) return;

        drag.current = {

            pointerId: event.pointerId,

            x: event.clientX,

            y: event.clientY,

            cx,

            cy,

            moved: false

        };

        event.currentTarget.setPointerCapture(

            event.pointerId

        );

    }


    /* =====================================
       DRAG MAP
    ===================================== */

    function move(event) {

        const current = drag.current;

        if (!current) return;

        if (
            current.pointerId !== event.pointerId
        ) return;

        const dx = event.clientX - current.x;

        const dy = event.clientY - current.y;

        if (Math.hypot(dx, dy) > 5) {

            current.moved = true;

        }

        if (current.moved) {

            setCenter(

                unproject(

                    current.cx - dx,

                    current.cy - dy,

                    zoom

                )

            );

        }

    }


    /* =====================================
       SELECT LOCATION
    ===================================== */

    function up(event) {

        const current = drag.current;

        if (!current) return;

        if (
            current.pointerId !== event.pointerId
        ) return;

        drag.current = null;

        if (

            event.currentTarget.hasPointerCapture(
                event.pointerId
            )

        ) {

            event.currentTarget.releasePointerCapture(
                event.pointerId
            );

        }

        if (current.moved || !onSelect) return;

        const rect =
            ref.current.getBoundingClientRect();

        const selected = unproject(

            left + event.clientX - rect.left,

            top + event.clientY - rect.top,

            zoom

        );

        if (valid(selected)) {

            onSelect(selected);

        }

    }


    /* =====================================
       CANCEL POINTER
    ===================================== */

    function cancel(event) {

        if (

            drag.current?.pointerId ===
            event.pointerId

        ) {

            drag.current = null;

        }

    }


    /* =====================================
       ZOOM CONTROLS
    ===================================== */

    function zoomIn() {

        setZoom(value =>

            Math.min(MAX_ZOOM, value + 1)

        );

    }

    function zoomOut() {

        setZoom(value =>

            Math.max(MIN_ZOOM, value - 1)

        );

    }


    /* =====================================
       FIT DELIVERY LOCATIONS
    ===================================== */

    function fitMap() {

        if (valid(rider) && valid(location)) {

            const result = getFit(

                rider,

                location,

                width,

                height

            );

            setCenter(result.center);

            setZoom(result.zoom);

        } else if (valid(location)) {

            setCenter(location);

        } else if (valid(rider)) {

            setCenter(rider);

        } else {

            setCenter(DEFAULT_LOCATION);

            setZoom(14);

        }

    }


    /* =====================================
       PREPARE DELIVERY ROUTE
    ===================================== */

    const routePoints = Array.isArray(route)

        ? route.filter(valid)

        : [];

    const polyline = routePoints.map(point => {

        const [x, y] = project(

            point,

            zoom

        );

        return `${x - left},${y - top}`;

    }).join(" ");


    /* =====================================
       MAP INTERFACE
    ===================================== */

    return (

        <div

            className="delivery-map"

            ref={ref}

        >

            <div

                className="map-surface"

                onPointerDown={down}

                onPointerMove={move}

                onPointerUp={up}

                onPointerCancel={cancel}

                onLostPointerCapture={cancel}

            >


                {/* MAP TILES */}

                {tiles}


                {/* DELIVERY ROAD ROUTE */}

                {routePoints.length > 1 && (

                    <svg

                        className="map-route"

                        width={width}

                        height={height}

                        aria-hidden="true"

                    >

                        {/* WHITE ROUTE OUTLINE */}

                        <polyline

                            points={polyline}

                            fill="none"

                            stroke="#ffffff"

                            strokeWidth="9"

                            strokeLinejoin="round"

                            strokeLinecap="round"

                        />


                        {/* RED DELIVERY ROUTE */}

                        <polyline

                            className="delivery-route-line"

                            points={polyline}

                            fill="none"

                            stroke="#b91c1c"

                            strokeWidth="5"

                            strokeLinejoin="round"

                            strokeLinecap="round"

                        />

                    </svg>

                )}


                {/* CUSTOMER HOME MARKER */}

                {marker(

                    location,

                    "Customer delivery location",

                    "home"

                )}


                {/* LIVE RIDER MARKER */}

                {marker(

                    rider,

                    "Delivery rider",

                    "rider"

                )}

            </div>


            {/* MAP CONTROLS */}

            <div className="map-controls">

                <button

                    type="button"

                    aria-label="Zoom in"

                    title="Zoom in"

                    disabled={zoom >= MAX_ZOOM}

                    onClick={zoomIn}

                >

                    +

                </button>

                <button

                    type="button"

                    aria-label="Zoom out"

                    title="Zoom out"

                    disabled={zoom <= MIN_ZOOM}

                    onClick={zoomOut}

                >

                    −

                </button>

                <button

                    type="button"

                    aria-label="Fit delivery locations"

                    title="Fit delivery locations"

                    onClick={fitMap}

                >

                    ◎

                </button>

            </div>


            {/* MAP ATTRIBUTION */}

            <a

                className="map-credit"

                href="https://www.openstreetmap.org/copyright"

                target="_blank"

                rel="noopener noreferrer"

            >

                © OpenStreetMap contributors

            </a>

        </div>

    );

}
