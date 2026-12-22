import React,{useState,useEffect} from 'react';
import {api,session,setSession} from '../services/api';
import {money,stages,blank} from '../utils/constants';
export default function Notifications({user,tab,T,notes,run,refresh,enable}){return <>{tab==='Notifications'&&<><h2>Notifications</h2>{user?<><button onClick={()=>run(enable)}>Enable phone notifications</button><button onClick={()=>run(async()=>{await api('/notifications/read','POST');await refresh()})}>Mark all read</button>{notes.map(n=><article key={n._id}><b>{n.message}</b><p>{new Date(n.createdAt).toLocaleString()}</p></article>)}</>:<button onClick={()=>T('Login')}>Sign in</button>}</>}</>}
