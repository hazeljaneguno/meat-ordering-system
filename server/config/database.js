import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Schedule from '../models/Schedule.js';
const E=process.env;
export async function connectDatabase(){await mongoose.connect(E.MONGODB_URI);if(E.ADMIN_EMAIL&&E.ADMIN_PASSWORD){if(E.ADMIN_PASSWORD.length<12)throw Error('Admin password must be 12+ characters');const email=E.ADMIN_EMAIL.toLowerCase().trim();await User.updateOne({email},{$setOnInsert:{email,name:'Administrator',role:'admin',password:await bcrypt.hash(E.ADMIN_PASSWORD,12)}},{upsert:true})}if(!await Schedule.countDocuments())await Schedule.insertMany([{name:'FORMON',start:'08:00',end:'09:00'},{name:'BONGABONG TOWN',start:'09:00',end:'12:00'}]);}
