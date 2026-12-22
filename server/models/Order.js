import mongoose from 'mongoose';
import {model} from './model.js';
const Order=model('Order',{user:mongoose.Schema.Types.ObjectId,name:String,phone:String,address:String,location:String,window:String,date:String,items:[{product:mongoose.Schema.Types.ObjectId,name:String,unit:String,quantity:Number,price:Number}],total:Number,status:{type:String,default:'Pending'}});
export default Order;
