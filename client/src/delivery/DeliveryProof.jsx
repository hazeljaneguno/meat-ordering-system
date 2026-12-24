import React, { useState, useRef } from 'react';
import { api } from '../services/api';
import '../styles/delivery-proof.css';

export function ProofEditor({ value, onChange, disabled, onBusy }) {
    const [error, setError] = useState('');
    const [processing, setProcessing] = useState(false);
    const camera = useRef(null);
    const gallery = useRef(null);
    async function choose(event) {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        setError(''); setProcessing(true); onBusy?.(true);
        onChange({...value, photo: ''});
        const url = URL.createObjectURL(file);
        try {
            if (file.size > 20 * 1024 * 1024) throw Error('Choose an image under 20 MB.');
            const image = new Image(); image.src = url; await image.decode();
            const canvas = document.createElement('canvas');
            const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
            canvas.width = Math.max(1, Math.round(image.width * scale));
            canvas.height = Math.max(1, Math.round(image.height * scale));
            const ctx = canvas.getContext('2d'); ctx.fillStyle = 'white'; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.drawImage(image,0,0,canvas.width,canvas.height);
            let photo = canvas.toDataURL('image/jpeg', .8);
            for (let q=.7; photo.length > 600000 && q >= .2; q-=.1) photo = canvas.toDataURL('image/jpeg', q);
            if (photo.length > 600000 || !photo.startsWith('data:image/jpeg;')) throw Error('Photo is too large. Try another photo.');
            onChange({...value, photo});
        } catch (e) { setError(e.message || 'Unable to read photo'); }
        finally { URL.revokeObjectURL(url); setProcessing(false); onBusy?.(false); }
    }
    const locked = disabled || processing;
    return <section className="proof-panel"><h4>Proof of delivery</h4><p>Photograph the delivered products, not people or private household details.</p>
        {value.photo && <img className="proof-image" src={value.photo} alt="Delivery photo preview"/>}
        <input hidden ref={camera} type="file" accept="image/*" capture="environment" onChange={choose}/>
        <input hidden ref={gallery} type="file" accept="image/*" onChange={choose}/>
        <div className="proof-actions"><button type="button" disabled={locked} onClick={()=>camera.current.click()}>Take photo</button><button type="button" disabled={locked} onClick={()=>gallery.current.click()}>Choose photo</button>{value.photo && <button type="button" disabled={locked} onClick={()=>onChange({...value,photo:''})}>Remove photo</button>}</div>
        <label>Received by<input value={value.receivedBy} maxLength={120} disabled={locked} onChange={e=>onChange({...value,receivedBy:e.target.value})}/></label>
        <label>Delivery note (optional)<textarea value={value.note} maxLength={500} disabled={locked} onChange={e=>onChange({...value,note:e.target.value})}/></label>
        {processing && <small>Preparing photo...</small>}{error && <p role="alert">{error}</p>}
    </section>;
}
export const emptyProof = () => ({photo:'', receivedBy:'', note:''});
export const proofReady = p => Boolean(p?.photo && p.receivedBy.trim());
export default function DeliveryProof({order}) {
    const [data,setData]=useState(null), [error,setError]=useState(''), [busy,setBusy]=useState(false);
    if (order.status !== 'Delivered') return null;
    async function load(){setBusy(true);setError('');try{setData(await api(`/orders/${order._id}/proof`));}catch(e){setError(e.message);}finally{setBusy(false);}}
    return <section className="proof-panel"><h4>Proof of delivery</h4>{data ? <><img className="proof-image" src={data.photo} alt="Proof of delivered products"/><p>Received by: {data.receivedBy}</p>{data.note && <p>{data.note}</p>}<small>Recorded: {new Date(data.uploadedAt).toLocaleString('en-PH',{timeZone:'Asia/Manila'})}</small><button type="button" onClick={()=>setData(null)}>Hide photo</button></> : <button type="button" disabled={busy} onClick={load}>{busy?'Loading...':'View delivery photo'}</button>}{error && <small role="alert">{error}</small>}</section>;
}
