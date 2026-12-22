import express from 'express';
import register from '../controllers/products.js';
const router=express.Router();
register(router);
export default router;
