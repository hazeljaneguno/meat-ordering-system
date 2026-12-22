import React,{useState,useEffect} from 'react';
import {api,session,setSession} from '../services/api';
import {money,stages,blank} from '../utils/constants';
export default function Dashboard({tab,products,orders,total}){return <>{tab==='Dashboard'&&<><h2>Admin dashboard</h2><div className="grid">{[['Orders',orders.length],['Products',products.length],['Delivered sales',money(orders.filter(o=>o.status==='Delivered').reduce((s,o)=>s+o.total,0))]].map(([k,v])=><article key={k}><small>{k}</small><h2>{v}</h2></article>)}</div></>}</>}
