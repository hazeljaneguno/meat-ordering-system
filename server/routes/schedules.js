import express from 'express';
import register from '../controllers/schedules.js';
const router=express.Router();
register(router);
export default router;
