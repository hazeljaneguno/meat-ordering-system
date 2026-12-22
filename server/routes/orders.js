import express from 'express';
import register from '../controllers/orders.js';
const router=express.Router();
register(router);
export default router;
