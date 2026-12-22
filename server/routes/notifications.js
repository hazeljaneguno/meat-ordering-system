import express from "express";

import register from "../controllers/notifications.js";


/* =========================================
   NOTIFICATION ROUTER
========================================= */

const router = express.Router();

register(router);

export default router;