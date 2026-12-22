import mongoose from 'mongoose';
import {model} from './model.js';
const User=model('User',{name:String,email:{type:String,unique:true},password:String,role:{type:String,default:'customer'}});
export default User;
