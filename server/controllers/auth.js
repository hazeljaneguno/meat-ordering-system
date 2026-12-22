import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import {wrap,fail} from '../middleware/errors.js';
import User from '../models/User.js';

export default function register(app){
    const limit=rateLimit({windowMs:900000,limit:30,message:{error:'Too many attempts; try again later'}});
    app.post('/api/register',limit,wrap(async(q,r)=>{
        const {name,email,password}=q.body||{};
        if(typeof name!=='string'||!name.trim()||name.length>120||typeof email!=='string'||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email.trim())||typeof password!=='string'||password.length<8||Buffer.byteLength(password)>72) fail('Enter valid name, email and password (8-72 bytes)');
        await User.create({name:name.trim(),email:email.trim().toLowerCase(),password:await bcrypt.hash(password,12),role:'customer'});
        r.status(201).json({ok:true});
    }));
    app.post('/api/login',limit,wrap(async(q,r)=>{
        const {email,password}=q.body||{};
        if(typeof email!=='string'||typeof password!=='string'||Buffer.byteLength(password)>72) fail('Invalid login',401);
        const u=await User.findOne({email:email.trim().toLowerCase()});
        if(!u||!await bcrypt.compare(password,u.password)) fail('Invalid login',401);
        r.json({token:jwt.sign({sub:u.id},process.env.JWT_SECRET,{expiresIn:'7d',algorithm:'HS256'}),name:u.name,role:u.role});
    }));
}
