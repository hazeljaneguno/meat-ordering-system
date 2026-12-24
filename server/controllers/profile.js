import { point } from "../services/tracking.js";
import mongoose from "mongoose";

import { auth } from "../middleware/auth.js";
import { wrap, fail } from "../middleware/errors.js";

import User from "../models/User.js";
import Schedule from "../models/Schedule.js";


export default function register(app) {

    /* =====================================
       GET CUSTOMER PROFILE
    ===================================== */

    app.get("/api/profile", auth, wrap(async (req, res) => {

        const user = await User.findById(req.user.id)
            .select("name email role delivery");

        if (!user) {
            fail("Account not found", 404);
        }

        res.json(user);

    }));


    /* =====================================
       SAVE DELIVERY INFORMATION
    ===================================== */

    app.patch(
        "/api/profile/delivery",
        auth,
        wrap(async (req, res) => {

            if (req.user.role !== "customer") {
                fail("Customer account required", 403);
            }

            const body = req.body || {};

            const phone = typeof body.phone === "string"
                ? body.phone.replace(/[\s-]/g, "")
                : "";

            const address = typeof body.address === "string"
                ? body.address.trim()
                : "";


            /* VALIDATE CONTACT NUMBER */

            if (!/^(09\d{9}|\+639\d{9})$/.test(phone)) {
                fail("Enter a valid contact number", 400);
            }


            /* VALIDATE ADDRESS */

            if (!address || address.length > 1000) {
                fail("Enter a valid delivery address", 400);
            }


            /* VALIDATE DELIVERY AREA */

            if (!mongoose.isValidObjectId(body.schedule)) {
                fail("Select a valid delivery area", 400);
            }

            const schedule = await Schedule.findOne({
                _id: body.schedule,
                available: true
            });

            if (!schedule) {
                fail("Delivery area is unavailable", 400);
            }


            /* SAVE CUSTOMER DELIVERY INFORMATION */

            const user = await User.findOneAndUpdate(

                {
                    _id: req.user.id,
                    role: "customer"
                },

                {
                    $set: {
                        delivery: {
                            phone,
                            address,
                            schedule: schedule._id,
                            deliveryLocation: point(body.deliveryLocation),
                            updatedAt: new Date()
                        }
                    }
                },

                {
                    returnDocument: "after",
                    runValidators: true
                }

            ).select("name email role delivery");

            if (!user) {
                fail("Customer account not found", 404);
            }

            res.json(user);

        })
    );

}