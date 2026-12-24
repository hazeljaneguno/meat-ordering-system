
import express from "express";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

import User from "../models/User.js";
import Order from "../models/Order.js";

import {
    auth,
    admin
} from "../middleware/auth.js";

import {
    wrap,
    fail
} from "../middleware/errors.js";


/* =========================================
   ROUTER CONFIGURATION
========================================= */

const router = express.Router();

const emailPattern =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


/* =========================================
   ACTIVE DELIVERY STATUSES
========================================= */

const openStatuses = [

    "Pending",

    "Confirmed",

    "Preparing",

    "Out for delivery",

    "On the way to your house"

];


/* =========================================
   VALIDATE MONGODB ID
========================================= */

function validId(id) {

    return mongoose.isObjectIdOrHexString(id);

}


/* =========================================
   RIDER AUTHORIZATION
========================================= */

const riderOnly = wrap(async (req, res, next) => {

    if (req.user?.role !== "rider") {

        fail("Delivery rider access required", 403);

    }

    const rider = await User.exists({

        _id: req.user.id,

        role: "rider",

        riderDisabled: {
            $ne: true
        }

    });

    if (!rider) {

        fail(
            "Your delivery rider account is disabled",
            403
        );

    }

    next();

});


/* =========================================
   ADMIN: GET DELIVERY RIDERS
========================================= */

router.get(

    "/api/admin/riders",

    auth,

    admin,

    wrap(async (req, res) => {

        const riders = await User.find({

            role: "rider"

        })

            .select(
                "name email photo role riderDisabled createdAt"
            )

            .sort({
                name: 1
            });

        res.set(
            "Cache-Control",
            "no-store"
        );

        res.json(riders);

    })

);


/* =========================================
   ADMIN: CREATE DELIVERY RIDER
========================================= */

router.post(

    "/api/admin/riders",

    auth,

    admin,

    wrap(async (req, res) => {

        const {
            name,
            email,
            password
        } = req.body || {};


        /* VALIDATE NAME */

        if (

            typeof name !== "string" ||

            !name.trim() ||

            name.trim().length > 120

        ) {

            fail("Enter a valid rider name", 400);

        }


        /* VALIDATE EMAIL */

        if (

            typeof email !== "string" ||

            email.trim().length > 254 ||

            !emailPattern.test(email.trim())

        ) {

            fail("Enter a valid email address", 400);

        }


        /* VALIDATE PASSWORD */

        if (

            typeof password !== "string" ||

            password.length < 12 ||

            Buffer.byteLength(password) > 72

        ) {

            fail(

                "Password must contain at least 12 characters and no more than 72 bytes",

                400

            );

        }


        /* NORMALIZE EMAIL */

        const cleanEmail = email
            .trim()
            .toLowerCase();


        /* CHECK EXISTING ACCOUNT */

        const existing = await User.exists({

            email: cleanEmail

        });

        if (existing) {

            fail("Email is already registered", 409);

        }


        /* CREATE RIDER ACCOUNT */

        let rider;

        try {

            rider = await User.create({

                name: name.trim(),

                email: cleanEmail,

                password: await bcrypt.hash(
                    password,
                    12
                ),

                role: "rider",

                riderDisabled: false

            });

        } catch (error) {

            if (error.code === 11000) {

                fail(
                    "Email is already registered",
                    409
                );

            }

            throw error;

        }


        /* RETURN ACCOUNT INFORMATION */

        res.status(201).json({

            _id: rider._id,

            name: rider.name,

            email: rider.email,

            role: rider.role,

            riderDisabled: rider.riderDisabled

        });

    })

);


/* =========================================
   ADMIN: ENABLE OR DISABLE RIDER
========================================= */

router.patch(

    "/api/admin/riders/:id",

    auth,

    admin,

    wrap(async (req, res) => {

        const { id } = req.params;

        const { disabled } = req.body || {};


        /* VALIDATE RIDER ID */

        if (!validId(id)) {

            fail("Invalid rider ID", 400);

        }


        /* VALIDATE ACCOUNT STATUS */

        if (typeof disabled !== "boolean") {

            fail("Specify a valid account status", 400);

        }


        /* UPDATE RIDER */

        const rider = await User.findOneAndUpdate(

            {
                _id: id,

                role: "rider"
            },

            {
                $set: {

                    riderDisabled: disabled

                }
            },

            {
                returnDocument: "after",

                runValidators: true
            }

        ).select(
            "name email role riderDisabled"
        );


        if (!rider) {

            fail("Delivery rider not found", 404);

        }


        /* STOP GPS WHEN RIDER IS DISABLED */

        if (rider.riderDisabled) {

            await Order.updateMany(

                {
                    assignedRider: rider._id,

                    status: {
                        $in: openStatuses
                    }
                },

                {
                    $set: {

                        trackingActive: false

                    },

                    $unset: {

                        riderLocation: 1

                    }
                }

            );

        }

        res.json(rider);

    })

);


/* =========================================
   ADMIN: ASSIGN RIDER TO ORDER
========================================= */

router.patch(

    "/api/admin/orders/:id/rider",

    auth,

    admin,

    wrap(async (req, res) => {

        const { id } = req.params;

        const { riderId } = req.body || {};


        /* VALIDATE ORDER ID */

        if (!validId(id)) {

            fail("Invalid order ID", 400);

        }


        /* VALIDATE RIDER ID */

        if (

            riderId !== null &&

            !validId(riderId)

        ) {

            fail("Invalid rider ID", 400);

        }


        /* FIND ORDER */

        const order = await Order.findById(id);

        if (!order) {

            fail("Order not found", 404);

        }


        /* CHECK DELIVERY STATUS */

        if (!openStatuses.includes(order.status) && !(order.status === "Arrived" && !order.assignedRider && riderId !== null)) {

            fail(

                "Rider assignment is locked for this order",

                409

            );

        }


        /* CHECK RIDER AVAILABILITY */

        if (riderId !== null) {

            const rider = await User.exists({

                _id: riderId,

                role: "rider",

                riderDisabled: {
                    $ne: true
                }

            });

            if (!rider) {

                fail(
                    "Select an active delivery rider",
                    400
                );

            }

        }


        /* PRESERVE EXISTING ASSIGNMENT */

        const currentRider = String(
            order.assignedRider || ""
        );

        const selectedRider = String(
            riderId || ""
        );

        if (currentRider === selectedRider) {

            await order.populate(

                "assignedRider",

                "name email riderDisabled"

            );

            return res.json(order);

        }


        /* SAVE NEW ASSIGNMENT */

        const updatedOrder =
            await Order.findOneAndUpdate(

                {

                    _id: id,

                    assignedRider:
                        order.assignedRider || null,

                    status: order.status

                },

                {

                    $set: {

                        assignedRider:
                            riderId || null,

                        assignedBy:
                            riderId
                                ? req.user.id
                                : null,

                        assignedAt:
                            riderId
                                ? new Date()
                                : null,

                        acceptedAt: null,

                        trackingActive: false,

                        estimatedArrivalAt: null

                    },

                    $unset: {

                        riderLocation: 1

                    }

                },

                {

                    returnDocument: "after",

                    runValidators: true

                }

            ).populate(

                "assignedRider",

                "name email riderDisabled"

            );


        if (!updatedOrder) {

            fail(

                "Order changed. Refresh and try again.",

                409

            );

        }

        res.json(updatedOrder);

    })

);


/* =========================================
   RIDER: GET ASSIGNED DELIVERIES
========================================= */

router.get(

    "/api/rider/orders",

    auth,

    riderOnly,

    wrap(async (req, res) => {

        const orders = await Order.find({

            assignedRider: req.user.id

        })

            .select(

                "name phone address " +

                "deliveryLocation " +

                "location window date " +

                "items total amountPaid " +

                "paymentMethod paymentStatus " +

                "creditApproved status " +

                "assignedRider assignedAt " +

                "acceptedAt trackingActive " +

                "estimatedArrivalAt riderLocation " +

                "deliveredAt"

            )

            .sort({

                date: 1,

                location: 1,

                createdAt: 1

            })

            .lean();


        /* PROTECT COMPLETED CUSTOMER LOCATIONS */

        const safeOrders = orders.map(order => {

            if (

                order.status === "Delivered" ||

                order.status === "Cancelled" ||

                order.status === "Canceled"

            ) {

                const {

                    phone,

                    address,

                    deliveryLocation,

                    riderLocation,

                    ...history

                } = order;

                return history;

            }

            return order;

        });


        res.set(

            "Cache-Control",

            "no-store"

        );

        res.json(safeOrders);

    })

);


/* =========================================
   RIDER: ACCEPT ASSIGNED DELIVERY
========================================= */

router.patch(

    "/api/rider/orders/:id/accept",

    auth,

    riderOnly,

    wrap(async (req, res) => {

        const { id } = req.params;


        /* VALIDATE ORDER ID */

        if (!validId(id)) {

            fail("Invalid order ID", 400);

        }


        /* FIND ASSIGNED ORDER */

        const order = await Order.findOne({

            _id: id,

            assignedRider: req.user.id

        });

        if (!order) {

            fail("Assigned delivery not found", 404);

        }


        /* CHECK DELIVERY STATUS */

        if (![...openStatuses, "Arrived"].includes(order.status)) {

            fail(

                "This delivery is no longer available",

                409

            );

        }


        /* ALREADY ACCEPTED */

        if (order.acceptedAt) {

            return res.json({

                ok: true,

                acceptedAt: order.acceptedAt

            });

        }


        /* ACCEPT DELIVERY */

        const updatedOrder =
            await Order.findOneAndUpdate(

                {

                    _id: id,

                    assignedRider: req.user.id,

                    acceptedAt: null,

                    status: {
                        $in: [...openStatuses, "Arrived"]
                    }

                },

                {

                    $set: {

                        acceptedAt: new Date()

                    }

                },

                {

                    returnDocument: "after",

                    runValidators: true

                }

            );


        if (!updatedOrder) {

            fail(

                "Delivery changed. Refresh and try again.",

                409

            );

        }


        res.json({

            ok: true,

            acceptedAt:
                updatedOrder.acceptedAt

        });

    })

);


/* =========================================
   EXPORT RIDER ROUTER
========================================= */

export default router;
