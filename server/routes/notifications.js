import express from 'express';
import register from '../controllers/notifications.js';
const router=express.Router();
register(router);
export default router;
