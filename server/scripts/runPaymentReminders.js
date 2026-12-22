import "dotenv/config";

import mongoose from "mongoose";

import {
    runPaymentReminders
} from "../services/paymentReminders.js";


/* =========================================
   RUN PAYMENT REMINDER JOB
========================================= */

async function start() {

    try {

        if (!process.env.MONGODB_URI) {

            throw new Error(
                "Missing MONGODB_URI"
            );

        }


        /* CONNECT MONGODB */

        await mongoose.connect(
            process.env.MONGODB_URI
        );

        console.log(

            "MongoDB connected:",

            mongoose.connection.name

        );


        /* CHECK PAYMENTS */

        const result =
            await runPaymentReminders();

        if (result.failed > 0) {

            process.exitCode = 1;

        }

    } catch (error) {

        console.error(

            "Payment reminder job failed:",

            error.message

        );

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

    }

}

await start();