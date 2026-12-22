import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import {wrap} from './errors.js';
const E=process.env;
export const auth=wrap(async(req,res,next)=>{try{const p=jwt.verify(req.headers.authorization?.split(' ')[1],E.JWT_SECRET,{algorithms:['HS256']});req.user=await User.findById(p.sub);if(!req.user)throw Error();next()}catch{res.status(401).json({error:'Please sign in'})}});export const admin=(q,r,n)=>q.user.role==='admin'?n():r.status(403).json({error:'Admin only'});
