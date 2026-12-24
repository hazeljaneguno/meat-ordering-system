import React,{useState,useRef} from 'react';
import {api} from '../services/api';
import '../styles/verification.css';
export default function VerifyEmail({user,onVerified}) {
 const [code,setCode]=useState(''),[message,setMessage]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[hidden,setHidden]=useState(false);
 const lock=useRef(false);
 if(user?.role!=='customer'||user.emailVerified===true)return null;
 async function act(confirm){if(lock.current)return;lock.current=true;setBusy(true);setError('');setMessage('');try{const result=await api(confirm?'/email/verification/confirm':'/email/verification/send','POST',confirm?{code}:{});if(confirm)onVerified(result);else setMessage('Code sent. Check your inbox and spam folder.');}catch(e){setError(e.message);}finally{lock.current=false;setBusy(false);}}
 return <section className="verify-email"><h3>Verify your email</h3><p>Verify {user.email} to receive order and delivery notifications.</p>{hidden?<button type="button" onClick={()=>setHidden(false)}>Verify email</button>:<><button type="button" disabled={busy} onClick={()=>act(false)}>Send / resend code</button><form onSubmit={e=>{e.preventDefault();act(true);}}><label>Six-digit code<input autoComplete="one-time-code" inputMode="numeric" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))} maxLength={6} required/></label><button disabled={busy||code.length!==6}>Verify email</button></form><button type="button" disabled={busy} onClick={()=>setHidden(true)}>Later</button></>}{message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}</section>;
}
