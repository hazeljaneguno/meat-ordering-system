import mongoose from 'mongoose';
import {model} from './model.js';
const Schedule=model('Schedule',{name:{type:String,required:true,unique:true,trim:true,uppercase:true},start:String,end:String,available:{type:Boolean,default:true}});
export default Schedule;
