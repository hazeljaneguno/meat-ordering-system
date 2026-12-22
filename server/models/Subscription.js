import mongoose from 'mongoose';
import {model} from './model.js';
const Subscription=model('Subscription',{user:mongoose.Schema.Types.ObjectId,endpoint:{type:String,unique:true},keys:{p256dh:String,auth:String}});
export default Subscription;
