import mongoose from 'mongoose';
export const model=(n,s)=>mongoose.model(n,new mongoose.Schema(s,{timestamps:true}));
