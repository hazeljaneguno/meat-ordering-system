import mongoose from 'mongoose';
import {auth,admin} from '../middleware/auth.js';
import {wrap,fail} from '../middleware/errors.js';
import {push,pushReady} from '../services/push.js';
import {sunday} from '../services/deliverySchedule.js';
import Product from '../models/Product.js';
import Schedule from '../models/Schedule.js';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import Subscription from '../models/Subscription.js';
const E=process.env;
export default function register(app){
app.post('/api/orders',auth,wrap(async(q,r)=>{const b=q.body||{};if(q.user.role==='admin')fail('Customer account required',403);if(typeof b.address!=='string'||!b.address.trim()||b.address.length>1000||typeof b.phone!=='string'||!/^(09\d{9}|\+639\d{9})$/.test(b.phone)||!Array.isArray(b.items)||!b.items.length||b.items.length>100)fail('Complete order details');const session=await mongoose.startSession();let order;try{await session.withTransaction(async()=>{const s=await Schedule.findOne({_id:b.schedule,available:true}).session(session);if(!s)fail('Delivery unavailable');let items=[],total=0;for(const i of b.items){const qty=Number(i.quantity);if(!Number.isFinite(qty)||qty<=0||qty>1000||Math.round(qty*1000)!==qty*1000)fail('Invalid quantity');const p=await Product.findOneAndUpdate({_id:i.product,available:true,stock:{$gte:qty}},{$inc:{stock:-qty}},{session});if(!p)fail('Product unavailable or insufficient stock');if(!Number.isInteger(qty*(p.unit==='kg'?4:1)))fail('Invalid quantity increment');items.push({product:p.id,name:p.name,unit:p.unit,quantity:qty,price:p.price});total+=Math.round(p.price*qty*100)/100} [order]=await Order.create([{user:q.user.id,name:q.user.name,phone:b.phone,address:b.address,location:s.name,window:s.start+' - '+s.end,date:sunday(),items,total:Math.round(total*100)/100}],{session})})}finally{await session.endSession()}r.json(order)}));
app.get('/api/orders',auth,wrap(async(q,r)=>r.json(await Order.find({user:q.user.id}).sort('-createdAt'))));app.get('/api/admin/orders',auth,admin,wrap(async(q,r)=>r.json(await Order.find().sort('date location createdAt'))));
const stages=['Pending','Confirmed','Preparing','Out for delivery','On the way to your house','Arrived','Delivered'];
app.patch('/api/admin/orders/:id/status',auth,admin,wrap(async(q,r)=>{const status=q.body.status;if(!stages.includes(status))fail('Invalid status');const o=await Order.findById(q.params.id);if(!o)fail('Order not found');if(stages.indexOf(status)!==stages.indexOf(o.status)+1)fail('Select next status');const message=status==='On the way to your house'?'We are heading to your house. Please be ready.':`Your order: ${status}`;let updated;await mongoose.connection.transaction(async session=>{updated=await Order.findOneAndUpdate({_id:o.id,status:o.status},{$set:{status}},{new:true,session});if(!updated)fail('Order changed; refresh',409);await Notification.create([{user:o.user,message}],{session});});if(pushReady){const subs=await Subscription.find({user:o.user});await Promise.allSettled(subs.map(async s=>{try{await push.sendNotification({endpoint:s.endpoint,keys:s.keys},JSON.stringify({title:'Fresh Meat Shop',body:message}))}catch(e){if([404,410].includes(e.statusCode))await s.deleteOne()}}))}r.json(updated)}));
}
