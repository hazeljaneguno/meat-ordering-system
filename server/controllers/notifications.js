import {auth,admin} from '../middleware/auth.js';
import {wrap,fail} from '../middleware/errors.js';
import Notification from '../models/Notification.js';
const E=process.env;
export default function register(app){
app.get('/api/notifications',auth,wrap(async(q,r)=>r.json(await Notification.find({user:q.user.id}).sort('-createdAt').limit(100))));app.post('/api/notifications/read',auth,wrap(async(q,r)=>{await Notification.updateMany({user:q.user.id},{read:true});r.json({ok:true})}));
}
