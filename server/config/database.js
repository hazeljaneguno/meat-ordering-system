import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Schedule from '../models/Schedule.js';

export async function connectDatabase() {
    const { MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!MONGODB_URI) throw new Error('Set MONGODB_URI');
    await mongoose.connect(MONGODB_URI);
    await Promise.all([User.init(), Schedule.init()]);
    if (ADMIN_EMAIL || ADMIN_PASSWORD) {
        const email = String(ADMIN_EMAIL || '').trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12 || Buffer.byteLength(ADMIN_PASSWORD) > 72) throw new Error('Set valid admin email and password (12-72 bytes)');
        const existing = await User.findOne({ email });
        if (existing && existing.role !== 'admin') throw new Error('Admin email belongs to a customer; choose another email');
        if (!existing) await User.create({ email, name: 'Administrator', role: 'admin', password: await bcrypt.hash(ADMIN_PASSWORD, 12) });
        console.log('Admin account ready');
    }
    if (!await Schedule.countDocuments()) await Schedule.insertMany([{name:'FORMON',start:'08:00',end:'09:00'},{name:'BONGABONG TOWN',start:'09:00',end:'12:00'}]);
    console.log('MongoDB connected');
}
