import {auth,admin} from '../middleware/auth.js';
import {wrap,fail} from '../middleware/errors.js';
import Product from '../models/Product.js';
const E=process.env;
export default function register(app){
app.get('/api/products',wrap(async(q,r)=>r.json(await Product.find({available:true,stock:{$gt:0}}))));
app.get('/api/admin/products',auth,admin,wrap(async(q,r)=>r.json(await Product.find())));
const productData=b=>({name:b.name,category:b.category,price:b.price,unit:b.unit,stock:b.stock});
app.post('/api/admin/products',auth,admin,wrap(async(q,r)=>r.json(await Product.create(productData(q.body)))));app.patch('/api/admin/products/:id',auth,admin,wrap(async(q,r)=>{const b=q.body;const data=typeof b.available==='boolean'?{available:b.available}:productData(b);r.json(await Product.findByIdAndUpdate(q.params.id,data,{new:true,runValidators:true}))}));
}
