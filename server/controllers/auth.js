import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import {wrap,fail} from '../middleware/errors.js';
import User from '../models/User.js';
const E=process.env;
export default function register(app){
const loginLimit=rateLimit({windowMs:900000,limit:30});
app.post('/api/register',loginLimit,wrap(async(q,r)=>{let {name,email,password}=q.body;if(!name?.trim()||!email?.includes('@')||typeof password!=='string'||password.length<8||password.length>72)fail('Enter name, email and password (8-72 characters)');await User.create({name,email:email.toLowerCase().trim(),password:await bcrypt.hash(password,12)});r.json({ok:true})}));
app.post('/api/login',loginLimit,wrap(async(q,r)=>{const u=await User.findOne({email:String(q.body.email).toLowerCase().trim()});if(!u||!await bcrypt.compare(String(q.body.password),u.password))return r.status(401).json({error:'Invalid login'});r.json({token:jwt.sign({sub:u.id},E.JWT_SECRET,{expiresIn:'7d'}),name:u.name,role:u.role})}));
}
