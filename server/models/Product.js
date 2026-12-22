import mongoose from 'mongoose';
import {model} from './model.js';
const Product=model('Product',{name:{type:String,required:true},category:String,price:{type:Number,min:0.01,required:true},unit:{type:String,enum:['kg','piece','pack','tray'],default:'kg'},stock:{type:Number,min:0,required:true},available:{type:Boolean,default:true}});
export default Product;
