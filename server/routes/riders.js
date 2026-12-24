import express from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Order from '../models/Order.js';
import {auth,admin} from '../middleware/auth.js';
import {wrap,fail} from '../middleware/errors.js';
const router=express.Router();
const riderOnly=(req,res,next)=>req.user.role==='rider'?next():res.status(403).json({error:'Rider only'});
const open=['Pending','Confirmed','Preparing','Out for delivery','On the way to your house'];
router.get('/api/admin/riders',auth,admin,wrap(async(req,res)=>res.json(await User.find({role:'rider'}).select('name email riderDisabled').sort('name'))));
router.post('/api/admin/riders',auth,admin,wrap(async(req,res)=>{
 const {name,email,password}=req.body||{};
 if(typeof name!=='string'||!name.trim()||name.length>120||typeof email!=='string'||email.length>254||!/^\S+@\S+\.\S+$/.test(email.trim())||typeof password!=='string'||password.length<12||Buffer.byteLength(password)>72)fail('Enter valid name, email and password (12 characters minimum)',400);
 const u=await User.create({name:name.trim(),email:email.trim().toLowerCase(),password:await bcrypt.hash(password,12),role:'rider'});res.status(201).json({_id:u.id,name:u.name,email:u.email});
}));
router.patch('/api/admin/riders/:id',auth,admin,wrap(async(req,res)=>{
 if(typeof req.body?.disabled!=='boolean')fail('Specify disabled',400);
 const u=await User.findOneAndUpdate({_id:req.params.id,role:'rider'},{$set:{riderDisabled:req.body.disabled}},{returnDocument:'after'}).select('name email riderDisabled');if(!u)fail('Rider not found',404);
 if(u.riderDisabled)await Order.updateMany({assignedRider:u.id,status:{$in:open}},{$set:{trackingActive:false,riderLocation:null}});res.json(u);
}));
router.patch('/api/admin/orders/:id/rider',auth,admin,wrap(async(req,res)=>{
 const id=req.body?.riderId;if(id!==null&&(!mongoose.isValidObjectId(id)||!await User.exists({_id:id,role:'rider',riderDisabled:{$ne:true}})))fail('Select an active rider',400);
 const o=await Order.findOneAndUpdate({_id:req.params.id,status:{$in:open}},{$set:{assignedRider:id,assignedAt:id?new Date():null,acceptedAt:null,trackingActive:false,riderLocation:null}},{returnDocument:'after'});if(!o)fail('Order cannot be assigned',409);res.json(o);
}));
router.get('/api/rider/orders',auth,riderOnly,wrap(async(req,res)=>{res.set('Cache-Control','no-store').json(await Order.find({assignedRider:req.user.id}).select('name phone address deliveryLocation location window date items total amountPaid paymentMethod paymentStatus creditApproved status assignedAt acceptedAt trackingActive estimatedArrivalAt riderLocation').sort('date location createdAt'));}));
router.patch('/api/rider/orders/:id/accept',auth,riderOnly,wrap(async(req,res)=>{const o=await Order.findOneAndUpdate({_id:req.params.id,assignedRider:req.user.id,status:{$in:open},acceptedAt:null},{$set:{acceptedAt:new Date()}},{returnDocument:'after'});if(!o)fail('Delivery unavailable or already accepted',409);res.json({ok:true});}));
export default router;
