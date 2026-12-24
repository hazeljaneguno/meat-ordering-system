import mongoose from 'mongoose';
const schema = new mongoose.Schema({
 user: {type: mongoose.Schema.Types.ObjectId, required:true, unique:true},
 email: {type:String, required:true},
 digest: {type:String, required:true},
 expiresAt: {type:Date, required:true},
 sentAt: {type:Date, required:true},
 attempts: {type:Number, default:0}
});
schema.index({expiresAt:1},{expireAfterSeconds:0});
export default mongoose.model('EmailVerification',schema);
