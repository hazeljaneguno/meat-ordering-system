import mongoose from 'mongoose';
import {model} from './model.js';
const Notification=model('Notification',{user:mongoose.Schema.Types.ObjectId,message:String,read:{type:Boolean,default:false}});
export default Notification;
