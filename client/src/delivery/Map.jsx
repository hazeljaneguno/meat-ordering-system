import React,{useState,useEffect,useRef} from 'react';
const size=256;
const valid=p=>p && Number.isFinite(p.latitude)&&Number.isFinite(p.longitude);
const project=(p,z)=>{const n=size*2**z, r=p.latitude*Math.PI/180;return [(p.longitude+180)/360*n,(1-Math.asinh(Math.tan(r))/Math.PI)/2*n]};
const unproject=(x,y,z)=>{const n=size*2**z;return {longitude:((x/n*360)%360+540)%360-180,latitude:Math.atan(Math.sinh(Math.PI*(1-2*Math.max(0,Math.min(n,y))/n)))*180/Math.PI}};
export default function Map({location,rider,onSelect,route}){
 const [center,setCenter]=useState(valid(location)?location:{latitude:12.75,longitude:121.48});
 const [zoom,setZoom]=useState(14);const [bounds,setBounds]=useState([320,260]);const ref=useRef(null);const drag=useRef(null);
 useEffect(()=>{const el=ref.current;const observer=new ResizeObserver(()=>setBounds([el.clientWidth,el.clientHeight]));observer.observe(el);return()=>observer.disconnect()},[]);
 useEffect(()=>{if(valid(location))setCenter(location);else if(valid(rider))setCenter(rider)},[location?.latitude,location?.longitude,valid(location)?null:rider?.latitude,valid(location)?null:rider?.longitude]);
 const [cx,cy]=project(center,zoom),[w,h]=bounds,left=cx-w/2,top=cy-h/2,n=2**zoom,tiles=[];
 for(let x=Math.floor(left/size);x<=Math.floor((left+w)/size);x++)for(let y=Math.floor(top/size);y<=Math.floor((top+h)/size);y++)if(y>=0&&y<n)tiles.push(<img key={`${zoom}-${x}-${y}`} draggable={false} alt="" src={`https://tile.openstreetmap.org/${zoom}/${((x%n)+n)%n}/${y}.png`} style={{left:x*size-left,top:y*size-top}}/>);
 function marker(p,label,cls){if(!valid(p))return null;const [x,y]=project(p,zoom);return <span className={'map-marker '+cls} style={{left:x-left,top:y-top}} title={label}>{label}</span>}
 function down(e){if(e.button!==0)return;drag.current={x:e.clientX,y:e.clientY,cx,cy,moved:false};e.currentTarget.setPointerCapture(e.pointerId)}
 function move(e){const d=drag.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)>5)d.moved=true;if(d.moved)setCenter(unproject(d.cx-dx,d.cy-dy,zoom))}
 function up(e){const d=drag.current;drag.current=null;if(d&&!d.moved&&onSelect){const r=ref.current.getBoundingClientRect();onSelect(unproject(left+e.clientX-r.left,top+e.clientY-r.top,zoom))}}
 return <div className="delivery-map" ref={ref}><div className="map-surface" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>drag.current=null}>{tiles}{route?.length>1&&<svg className="map-route" width={w} height={h}><polyline points={route.map(p=>{const [x,y]=project(p,zoom);return `${x-left},${y-top}`}).join(' ')} fill="none" stroke="#15803d" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"/></svg>}{marker(location,'Home','home')}{marker(rider,'Rider','rider')}</div><div className="map-controls"><button type="button" onClick={()=>setZoom(z=>Math.min(18,z+1))}>+</button><button type="button" onClick={()=>setZoom(z=>Math.max(3,z-1))}>−</button><button type="button" onClick={()=>{if(valid(rider)&&valid(location)){setCenter({latitude:(rider.latitude+location.latitude)/2,longitude:(rider.longitude+location.longitude)/2});let z=18;while(z>3){const a=project(rider,z),b=project(location,z);if(Math.abs(a[0]-b[0])<w*.7&&Math.abs(a[1]-b[1])<h*.7)break;z--}setZoom(z)}else if(valid(location))setCenter(location);else if(valid(rider))setCenter(rider)}}>Fit</button></div><a className="map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></div>
}
