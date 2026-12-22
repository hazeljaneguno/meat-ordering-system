import express from "express";

import register from "../controllers/orders.js";

import registerPayment from "../controllers/orderPayment.js";


const router = express.Router();


/* ========================================
   ORDER AND DELIVERY ROUTES
========================================= */

register(router);


/* ========================================
   PAYMENT AND REMINDER ROUTES
========================================= */

registerPayment(router);


/* ========================================
   EXPORT ROUTER
========================================= */

export default router;