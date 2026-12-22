import { auth } from "../middleware/auth.js";

import { wrap, fail } from "../middleware/errors.js";

import Notification from "../models/Notification.js";

import User from "../models/User.js";


/* =========================================
   DEFAULT NOTIFICATION SETTINGS
========================================= */

const DEFAULT_SETTINGS = {

    email: true,

    push: true,

    orderUpdates: true,

    deliveryUpdates: true,

    paymentReminders: true

};


/* =========================================
   REGISTER NOTIFICATION ROUTES
========================================= */

export default function register(app) {


    /* =====================================
       GET CUSTOMER NOTIFICATIONS
    ===================================== */

    app.get(

        "/api/notifications",

        auth,

        wrap(async (req, res) => {

            const notifications = await Notification.find({

                user: req.user.id

            })

                .sort("-createdAt")

                .limit(100);

            res.json(notifications);

        })

    );


    /* =====================================
       MARK ALL NOTIFICATIONS AS READ
    ===================================== */

    app.post(

        "/api/notifications/read",

        auth,

        wrap(async (req, res) => {

            await Notification.updateMany(

                {
                    user: req.user.id,
                    read: { $ne: true }
                },

                {
                    $set: {
                        read: true
                    }
                }

            );

            res.json({
                ok: true
            });

        })

    );


    /* =====================================
       GET NOTIFICATION SETTINGS
    ===================================== */

    app.get(

        "/api/notifications/settings",

        auth,

        wrap(async (req, res) => {

            const user = await User.findById(
                req.user.id
            )
                .select("email emailVerified notifications")
                .lean();

            if (!user) {

                fail("Account not found", 404);

            }

            res.json({

                emailAddress: user.email,

                emailVerified: user.emailVerified === true,

                settings: {

                    ...DEFAULT_SETTINGS,

                    ...user.notifications

                }

            });

        })

    );


    /* =====================================
       UPDATE NOTIFICATION SETTINGS
    ===================================== */

    app.patch(

        "/api/notifications/settings",

        auth,

        wrap(async (req, res) => {

            const body = req.body || {};

            const updates = {};


            /* VALIDATE ALLOWED SETTINGS */

            for (const key of Object.keys(DEFAULT_SETTINGS)) {

                if (
                    Object.prototype.hasOwnProperty.call(
                        body,
                        key
                    )
                ) {

                    if (typeof body[key] !== "boolean") {

                        fail(
                            `Invalid notification setting: ${key}`,
                            400
                        );

                    }

                    updates[`notifications.${key}`] =
                        body[key];

                }

            }


            /* CHECK AVAILABLE UPDATES */

            if (!Object.keys(updates).length) {

                fail("No valid notification settings", 400);

            }


            /* SAVE CUSTOMER PREFERENCES */

            const user = await User.findByIdAndUpdate(

                req.user.id,

                {
                    $set: updates
                },

                {
                    returnDocument: "after",
                    runValidators: true
                }

            )
                .select("email emailVerified notifications")
                .lean();


            if (!user) {

                fail("Account not found", 404);

            }


            /* RETURN UPDATED SETTINGS */

            res.json({

                ok: true,

                emailAddress: user.email,

                emailVerified: user.emailVerified === true,

                settings: {

                    ...DEFAULT_SETTINGS,

                    ...user.notifications

                }

            });

        })

    );

}