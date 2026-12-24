import { randomInt, createHmac, timingSafeEqual } from 'node:crypto';
import { Resend } from 'resend';
import EmailVerification from '../models/EmailVerification.js';
import User from '../models/User.js';
import { fail } from '../middleware/errors.js';
const digest = (user,email,code) => createHmac('sha256',process.env.JWT_SECRET).update(`${user}:${email}:${code}`).digest('hex');
export async function sendVerification(user) {
 if(user.role !== 'customer' || user.emailVerified) return;
 const key=process.env.RESEND_API_KEY?.trim(), from=process.env.EMAIL_FROM?.trim();
 if(!key || !from) fail('Email verification is not configured',503);
 const now=new Date(), code=String(randomInt(0,1000000)).padStart(6,'0');
 const hash=digest(user.id,user.email,code);
 let record;
 try {
 record=await EmailVerification.findOneAndUpdate({user:user._id,sentAt:{$lte:new Date(+now-60000)}},{$set:{email:user.email,digest:hash,sentAt:now,expiresAt:new Date(+now+600000),attempts:0}},{upsert:true,returnDocument:'after'});
 } catch(e) {if(e.code===11000) fail('Please wait 60 seconds before requesting another code',429); throw e;}
 try {
 const {data,error}=await new Resend(key).emails.send({from,to:[user.email],subject:'Fresh Meat Shop email verification',text:`Your verification code is ${code}. It expires in 10 minutes. If you did not request it, ignore this email.`});
 if(error || !data?.id) throw new Error('Provider rejected verification email');
 } catch(e) {await EmailVerification.deleteOne({_id:record._id,digest:hash}); console.error('[VERIFY] Email send failed'); fail('Unable to send verification email. Try again later.',503);}
}
export async function verifyCode(user,code) {
 if(user.role!=='customer') fail('Customer account required',403);
 if(user.emailVerified) return;
 if(typeof code!=='string'||!/^\d{6}$/.test(code)) fail('Enter a six-digit code',400);
 const record=await EmailVerification.findOneAndUpdate({user:user._id,email:user.email,expiresAt:{$gt:new Date()},attempts:{$lt:5}},{$inc:{attempts:1}},{returnDocument:'after'});
 if(!record) fail('Code expired or attempts exhausted. Request a new code.',400);
 if(!timingSafeEqual(Buffer.from(record.digest,'hex'),Buffer.from(digest(user.id,user.email,code),'hex'))) fail('Incorrect verification code',400);
 const consumed=await EmailVerification.deleteOne({_id:record._id,digest:record.digest,expiresAt:{$gt:new Date()}});
 if(!consumed.deletedCount) fail('Code already used or replaced',400);
 const result=await User.updateOne({_id:user._id,email:user.email,role:'customer'},{$set:{emailVerified:true}});
 if(!result.matchedCount) fail('Account changed. Sign in again.',409);
}
