import {auth,admin} from '../middleware/auth.js';
import {wrap,fail} from '../middleware/errors.js';
import Product from '../models/Product.js';

function productData(b, current = {}) {
    const data = {};
    for (const key of ['name','category','price','stock','unit','available']) if (Object.hasOwn(b,key)) data[key] = b[key];
    const p = {...current,...data};
    if (typeof p.name !== 'string' || !p.name.trim() || typeof p.category !== 'string' || !p.category.trim()) fail('Name and category required');
    if (!['kg','piece','pack','tray'].includes(p.unit)) fail('Invalid unit');
    for (const key of ['price','stock']) if (!['number','string'].includes(typeof p[key]) || String(p[key]).trim()==='' || !Number.isFinite(Number(p[key]))) fail('Invalid '+key);
    if (Number(p.price)<=0 || Number(p.stock)<0 || !Number.isInteger(Number(p.stock)*(p.unit==='kg'?4:1))) fail('Invalid price or stock increment');
    if ('available' in data && typeof data.available !== 'boolean') fail('Invalid availability');
    for (const key of ['name','category']) if (key in data) data[key]=data[key].trim();
    for (const key of ['price','stock']) if (key in data) data[key]=Number(data[key]);
    return data;
}
export default function register(app){
    app.get('/api/products',wrap(async(q,r)=>r.json(await Product.find({available:true,stock:{$gt:0}}))));
    app.get('/api/admin/products',auth,admin,wrap(async(q,r)=>r.json(await Product.find())));
    app.post('/api/admin/products',auth,admin,wrap(async(q,r)=>r.status(201).json(await Product.create(productData(q.body,{unit:'kg'})))));
    app.patch('/api/admin/products/:id',auth,admin,wrap(async(q,r)=>{
        const p=await Product.findById(q.params.id); if(!p) fail('Product not found',404);
        const data=productData(q.body,p.toObject());
        const updated = await Product.findOneAndUpdate(

    {
        _id: p.id,
        updatedAt: p.updatedAt
    },

    {
        $set: data
    },

    {
        returnDocument: "after",
        runValidators: true
    }

);
        if(!updated) fail('Product changed; refresh and retry',409); r.json(updated);
    }));
}
