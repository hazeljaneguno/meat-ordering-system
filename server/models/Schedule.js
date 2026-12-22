import mongoose from 'mongoose';
import {model} from './model.js';
const Schedule=model('Schedule',{name:String,start:String,end:String,available:{type:Boolean,default:true}});
export default Schedule;
