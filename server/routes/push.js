import express from 'express';
import register from '../controllers/push.js';
const router=express.Router();
register(router);
export default router;
