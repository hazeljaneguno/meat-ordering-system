import {auth,admin} from '../middleware/auth.js';
import {wrap,fail} from '../middleware/errors.js';
import Schedule from '../models/Schedule.js';
const E=process.env;
export default function register(app){
app.get('/api/schedules',wrap(async(q,r)=>r.json(await Schedule.find({available:true}))));
app.get('/api/admin/schedules',auth,admin,wrap(async(q,r)=>r.json(await Schedule.find())));const scheduleData=b=>{if(!b.name?.trim()||!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.end)||b.start>=b.end)fail('Invalid schedule');return {name:b.name,start:b.start,end:b.end,available:b.available!==false}};
app.post('/api/admin/schedules',auth,admin,wrap(async(q,r)=>r.json(await Schedule.create(scheduleData(q.body)))));app.patch('/api/admin/schedules/:id',auth,admin,wrap(async(q,r)=>r.json(await Schedule.findByIdAndUpdate(q.params.id,scheduleData(q.body),{new:true}))));
}
