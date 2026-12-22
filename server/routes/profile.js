import express from "express";

import register from "../controllers/profile.js";

const router = express.Router();

register(router);

export default router;