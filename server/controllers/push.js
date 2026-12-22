import {auth,admin} from '../middleware/auth.js';
import {wrap,fail} from '../middleware/errors.js';
import {push,pushReady} from '../services/push.js';
import Subscription from '../models/Subscription.js';
const E=process.env;
export default function register(app){
app.get('/api/push/key',(q,r)=>r.json({key:pushReady?E.VAPID_PUBLIC_KEY:null}));app.post('/api/push/subscribe',auth,wrap(async(q,r)=>{const {endpoint,keys}=q.body;let u;try{u=new URL(endpoint)}catch{fail('Invalid endpoint')}if(u.protocol!=='https:'||!['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','notify.windows.com'].some(h=>u.hostname===h||u.hostname.endsWith('.'+h))||!keys?.p256dh||!keys?.auth)fail('Unsupported push endpoint');await Subscription.findOneAndUpdate({endpoint},{user:q.user.id,endpoint,keys},{upsert:true});r.json({ok:true})}));app.post('/api/push/unsubscribe',auth,wrap(async(q,r)=>{await Subscription.deleteOne({user:q.user.id,endpoint:q.body.endpoint});r.json({ok:true})}));
}
