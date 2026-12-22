import Checkout from './Checkout';
import React,{useState,useEffect} from 'react';
import {api,session,setSession} from '../services/api';
import {money,stages,blank} from '../utils/constants';
export default function Cart({user,tab,T,schedules,cart,C,run,refresh,entries,total}){return <>{tab==='Cart'&&<><h2>Your cart</h2>{entries.map(({p,quantity})=><article key={p._id} className="line"><b>{p.name}</b><input aria-label="Quantity" type="number" min={0} max={p.stock} step={p.unit==='kg'?0.25:1} value={quantity} onChange={e=>C({...cart,[p._id]:Number(e.target.value)})}/>{p.unit} · {money(quantity*p.price)}<button onClick={()=>C({...cart,[p._id]:0})}>Remove</button></article>)}<h2>Total {money(total)}</h2><Checkout {...{user,T,run,entries,C,refresh,schedules}}/></>}</>}
