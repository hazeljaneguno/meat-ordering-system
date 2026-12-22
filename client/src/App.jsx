import React,{useState,useEffect} from 'react';
import {api,session,setSession} from './services/api';
import {money,stages,blank} from './utils/constants';
import {enable as enablePush} from './services/push';
import Header from './components/Header';
import Login from "./auth/Login";
import Shop from "./customer/Shop";
import Cart from "./customer/Cart";
import Dashboard from "./admin/Dashboard";
import Products from "./admin/Products";
import Schedules from "./admin/Schedules";
import Orders from "./components/Orders";
import Notifications from "./customer/Notifications";
function App(){const [user,U]=useState(session),[tab,T]=useState('Shop'),[products,P]=useState([]),[schedules,S]=useState([]),[orders,O]=useState([]),[notes,N]=useState([]),[cart,C]=useState({}),[error,E]=useState(''),[register,R]=useState(false),[edit,D]=useState(blank),[sched,H]=useState({name:'',start:'08:00',end:'09:00',available:true});const admin=user?.role==='admin';const run=async f=>{E('');try{await f()}catch(e){E(e.message)}};async function refresh(){P(await api(admin?'/admin/products':'/products'));S(await api(admin?'/admin/schedules':'/schedules'));if(user){O(await api(admin?'/admin/orders':'/orders'));N(await api('/notifications'))}}useEffect(()=>{run(refresh);const t=setInterval(()=>refresh().catch(()=>{}),10000);return()=>clearInterval(t)},[user]);useEffect(()=>{T(admin?'Dashboard':'Shop')},[user]);const entries=Object.entries(cart).map(([id,quantity])=>({p:products.find(p=>p._id===id),quantity})).filter(x=>x.p&&x.quantity>0);const total=entries.reduce((s,x)=>s+x.p.price*x.quantity,0);const enable=()=>enablePush(E);
const pageProps={user,U,tab,T,products,P,schedules,S,orders,O,notes,N,cart,C,error,E,register,R,edit,D,sched,H,admin,run,refresh,entries,total,enable};
return <><Header {...pageProps}/><main>{error&&<aside>{error}</aside>}<Login {...pageProps}/><Shop {...pageProps}/><Cart {...pageProps}/><Dashboard {...pageProps}/><Products {...pageProps}/><Schedules {...pageProps}/><Orders {...pageProps}/><Notifications {...pageProps}/></main></>}
export default App;
