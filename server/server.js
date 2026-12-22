import "dotenv/config";

import app from "./app.js";

import { connectDatabase } from "./config/database.js";


/* ========================================
   SERVER CONFIGURATION
======================================== */

const PORT = Number(process.env.PORT || 5000);

const HOST = "0.0.0.0";


/* ========================================
   START BACKEND SERVER
======================================== */

async function startServer() {

    try {

        // Connect to MongoDB
        await connectDatabase();

        // Start Express server
        const server = app.listen(PORT, HOST, () => {

            console.log("================================");

            console.log("Fresh Meat Shop Backend");

            console.log(`Server running on port ${PORT}`);

            console.log("================================");

        });


        /* SERVER ERROR HANDLING */

        server.on("error", error => {

            if (error.code === "EADDRINUSE") {

                console.error(
                    `Port ${PORT} is already in use.`
                );

            } else {

                console.error(
                    "Server error:",
                    error.message
                );

            }

            process.exit(1);

        });

    } catch (error) {

        console.error(
            "Backend startup failed:",
            error.message
        );

        process.exit(1);

    }

}


/* ========================================
   INITIALIZE SERVER
======================================== */

startServer();