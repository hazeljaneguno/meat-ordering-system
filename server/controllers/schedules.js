import {auth,admin} from '../middleware/auth.js';
import {wrap,fail} from '../middleware/errors.js';
import Schedule from '../models/Schedule.js';

function scheduleData(b,current={}) {
    const data={};
    for(const key of ['name','start','end','available']) if(Object.hasOwn(b,key)) data[key]=b[key];
    const s={...current,...data};
    const time=/^([01]\d|2[0-3]):[0-5]\d$/;
    if(typeof s.name!=='string'||!s.name.trim()||!time.test(s.start)||!time.test(s.end)||s.start>=s.end) fail('Invalid schedule');
    if('available' in data && typeof data.available!=='boolean') fail('Invalid availability');
    if('name' in data) data.name=data.name.trim().toUpperCase();
    return data;
}
export default function register(app){
    app.get('/api/schedules',wrap(async(q,r)=>r.json(await Schedule.find({available:true}).sort('start'))));
    app.get('/api/admin/schedules',auth,admin,wrap(async(q,r)=>r.json(await Schedule.find().sort('start'))));
    app.post('/api/admin/schedules',auth,admin,wrap(async(q,r)=>r.status(201).json(await Schedule.create(scheduleData(q.body)))));
    app.patch('/api/admin/schedules/:id',auth,admin,wrap(async(q,r)=>{
        const s=await Schedule.findById(q.params.id); if(!s) fail('Schedule not found',404);
        const updated = await Schedule.findOneAndUpdate(

    {
        _id: s.id,
        updatedAt: s.updatedAt
    },

    {
        $set: scheduleData(
            q.body,
            s.toObject()
        )
    },

    {
        returnDocument: "after",
        runValidators: true
    }

);
        if(!updated) fail('Schedule changed; refresh and retry',409); r.json(updated);
    }));
}
