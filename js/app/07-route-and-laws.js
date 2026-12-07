// js/app/07-route-and-laws.js — route planning, state towing laws and trailer brake rules.
// ---------- route & laws ----------
const law=st=>LAW[st]||{basis:'gross',rule:'std'};
const lawTxt=st=>law(st).txt||fmt(law(st).all)+' lb';
const isRV=r=>r.cat?['tt','fw'].includes(r.cat):r.type==='fw';
function effTh(st,r){const L=law(st);return L.rule==='nh'?(isRV(r)?1500:3000):L.rule==='pa'?3000:L.rule==='std'?(isRV(r)&&L.rv?L.rv:L.all):null}
$('#cities').innerHTML=CITIES.map(c=>`<option value="${c.label}">`).join('')+Object.values(NAMES).map(n=>`<option value="${n}">`).join('');
const hav=(a,b)=>{const R=3959,r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r,x=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
function parseLoc(s){s=(s||'').trim();if(!s)return null;const l=s.toLowerCase();
 let c=CITIES.find(c=>c.label.toLowerCase()===l)||CITIES.find(c=>c.label.toLowerCase().startsWith(l));if(c)return{st:c.st,pt:[c.lat,c.lon],label:c.label};
 let st=Object.keys(NAMES).find(k=>k.toLowerCase()===l||NAMES[k].toLowerCase()===l);
 if(!st){const m=s.match(/,\s*([A-Za-z]{2})\s*$/);if(m&&NAMES[m[1].toUpperCase()])st=m[1].toUpperCase()}
 if(!st)st=Object.keys(NAMES).find(k=>l.endsWith(' '+NAMES[k].toLowerCase()));
 return st?{st,pt:HUB[st]||[0,0],label:s}:null}
function leg(a,b){
 if(a.st===b.st)return{states:[a.st],mi:hav(a.pt,b.pt)};
 const dist={S:0},real={S:0},prev={},done=new Set(),nodes=Object.keys(HUB).concat('S','E');
 const nb=n=>{let o=[];if(n==='S')o=[a.st,...ADJ[a.st]].map(k=>[k,hav(a.pt,HUB[k])]);else if(n!=='E'){o=ADJ[n].map(k=>[k,hav(HUB[n],HUB[k])]);if(n===b.st||ADJ[b.st].includes(n))o.push(['E',hav(HUB[n],b.pt)])}return o};
 while(true){let u=null;for(const n of nodes)if(!done.has(n)&&dist[n]!=null&&(u===null||dist[n]<dist[u]))u=n;if(u===null||u==='E')break;done.add(u);for(const[v,w]of nb(u)){const c=w**1.3;if(dist[v]==null||dist[u]+c<dist[v]){dist[v]=dist[u]+c;real[v]=real[u]+w;prev[v]=u}}}
 if(dist.E==null)return null;const path=[];for(let n=prev.E;n&&n!=='S';n=prev[n])path.unshift(n);
 if(path[0]!==a.st)path.unshift(a.st);if(path[path.length-1]!==b.st)path.push(b.st);return{states:path,mi:real.E};
}
const TILE={AK:[0,0],ME:[11,0],WI:[6,1],VT:[10,1],NH:[11,1],WA:[1,2],ID:[2,2],MT:[3,2],ND:[4,2],MN:[5,2],IL:[6,2],MI:[7,2],NY:[9,2],MA:[10,2],OR:[1,3],NV:[2,3],WY:[3,3],SD:[4,3],IA:[5,3],IN:[6,3],OH:[7,3],PA:[8,3],NJ:[9,3],CT:[10,3],RI:[11,3],CA:[1,4],UT:[2,4],CO:[3,4],NE:[4,4],MO:[5,4],KY:[6,4],WV:[7,4],VA:[8,4],MD:[9,4],DE:[10,4],AZ:[2,5],NM:[3,5],KS:[4,5],AR:[5,5],TN:[6,5],NC:[7,5],SC:[8,5],OK:[4,6],LA:[5,6],MS:[6,6],AL:[7,6],GA:[8,6],HI:[0,7],TX:[4,7],FL:[9,7]};
function brakeStat(st,c){const r=c.r,L=law(st),G=c.G,rv=isRV(r);let need;
 if(L.rule==='perf'){if(r.brakes==='none'&&G>3000)return['warn','No set weight, but brakes are likely needed to stop in time'];return['ok',r.brakes==='none'?'No set weight; light trailer':'Stopping standard; you have brakes']}
 if(L.rule==='mo')need=r.type==='fw';
 else if(L.rule==='nh')need=rv?G>1500:(G>=3000||c.Ta>0.4*(c.t.fawr+c.t.rawr));
 else if(L.rule==='pa')need=G>3000||G>0.4*c.truck;
 else need=(L.basis==='unladen'?r.dry:G)>=(rv&&L.rv?L.rv:L.all);
 if(need&&r.brakes==='none')return['bad','Brakes required: your trailer has none'];
 if(need)return['ok','Brakes required: you have them'];
 return['ok',L.rule==='mo'?'Not a fifth wheel; no threshold':'Not required at your weight']}
function routeCalc(){const R=S.route,a=parseLoc(R.from),b=parseLoc(R.to),v=parseLoc(R.via);
 if(!a||!b)return{err:'Enter a start and destination as "City, ST" or a state name.'};
 if([a,b,v].some(x=>x&&(x.st==='HI'||x.st==='AK')))return{err:'The route planner covers the lower 48. Alaska is reached through Canada and Hawaii isn\'t reachable by road; see the full state table below.'};
 const legs=v?[leg(a,v),leg(v,b)]:[leg(a,b)];if(legs.some(x=>!x))return{err:'No road route found between those states.'};
 const states=[];legs.forEach(l=>l.states.forEach(s=>{if(states[states.length-1]!==s)states.push(s)}));
 const mi=legs.reduce((s,l)=>s+l.mi,0)*1.08;return{a,b,v,states,mi,hrs:mi/(R.mph||58),gal:mi/(R.mpg||10)}}
function renderRoute(){
 const out=$('#rOut'),x=routeCalc();lastStates=x.err?null:x;
 if(x.err){out.innerHTML=`<p class="strict">${esc(x.err)}</p>`+lawTable();return}
 const{a,b,v,states,mi,hrs,gal}=x,R=S.route,cc=compute(),G=cc.G,none=cc.none;
 const th=states.map(s=>[effTh(s,cc.r),s]).filter(p=>p[0]!=null).sort((p,q)=>p[0]-q[0])[0],slow=states.filter(s=>SPD[s]);
 const bads=none?[]:states.filter(s=>brakeStat(s,cc)[0]==='bad'),warns=none?[]:states.filter(s=>brakeStat(s,cc)[0]==='warn');
 const T2=12,tile=([cx,cy])=>[cx*T2+T2/2,cy*T2+T2/2];
 let m=Object.entries(TILE).map(([k,p])=>{const on=states.includes(k),bad=bads.includes(k),[cx,cy]=tile(p);return`<rect x="${cx-5.4}" y="${cy-5.4}" width="10.8" height="10.8" rx="1.5" style="fill:${bad?'#e0675e':on?'#ffc81e':'var(--line)'}"/><text x="${cx}" y="${cy+.2}" text-anchor="middle" dominant-baseline="middle" font-size="3.6" font-weight="700" style="fill:${on?'#1a1a1a':'var(--mute)'}">${k}</text>`}).join('');
 m+=`<polyline points="${states.map(s=>tile(TILE[s]).join(',')).join(' ')}" fill="none" style="stroke:var(--ink)" stroke-width=".9" stroke-linejoin="round" stroke-dasharray="2 1.2" opacity=".7"/>`;
 const q=encodeURIComponent,url=`https://www.google.com/maps/dir/?api=1&origin=${q(a.label)}&destination=${q(b.label)}${v?'&waypoints='+q(v.label):''}&travelmode=driving`;
 out.innerHTML=`<p class="trip"><b>≈ ${fmt(mi)} mi</b> · ${hrs.toFixed(1)} h driving at ${R.mph} mph · ≈ ${fmt(gal)} gal</p>
<p class="hint">State sequence and distance are estimates from a state-to-state network, not turn-by-turn routing. <a href="${url}">Open this trip in Google Maps</a> to confirm the roads.</p>
<svg class="tiles" viewBox="0 0 ${12*T2} ${8*T2}" role="img" aria-label="Map of states on route: ${states.join(', ')}">${m}</svg>
${none?`<div class="strict"><b>${states.length} state${states.length>1?'s':''}: ${states.map(s=>NAMES[s]).join(' → ')}.</b><br>No trailer selected, so trailer brake thresholds and towing speed limits don't apply. Pick a trailer to see each state's rules.</div>`:`<div class="strict"><b>${states.length} state${states.length>1?'s':''}: ${states.map(s=>NAMES[s]).join(' → ')}.</b><br>Strictest brake rule for this trailer on this route: ${th?`${NAMES[th[1]]}, brakes at ${fmt(th[0])} lb${isRV(cc.r)?' (travel-trailer rule)':''}`:'none with a fixed weight'}. Your loaded trailer: ${fmt(G)} lb, brakes: ${({none:'none',electric:'electric',surge:'surge',eoh:'electric-over-hydraulic'})[S.trailer.brakes]}.${bads.length?` <span class="bad"><b>Not legal without brakes in ${bads.join(', ')}.</b></span>`:''}${warns.length?` <span class="warn">Check brakes for ${warns.join(', ')} (stopping-distance rule).</span>`:''}${slow.length?`<br>Reduced towing speed limits: ${slow.map(s=>s+' ('+SPD[s].split(' (')[0]+')').join('; ')}.`:''}</div>
<div class="states">${states.map((s,i)=>{const[bs,bm]=brakeStat(s,cc);return`<div class="st"><h3><span>${i+1}. ${NAMES[s]}</span><em>${s}</em></h3><p><span class="pill ${bs}">${bm}</span></p><p>Trailer brakes required at: <b>${lawTxt(s)}</b></p><p>Towing speed: ${SPD[s]||'Posted limit; no separate towing limit found'}</p>${NOTE[s]?`<p class="hint">${NOTE[s]}</p>`:''}</div>`}).join('')}</div>
`}${none?'':`<h3 style="margin-top:22px">Rules that apply almost everywhere</h3>
<ul class="prac">${UNIV.map(u=>`<li>${u}</li>`).join('')}</ul>`}${lawTable()}`;
}
const UNIV=['Safety chains or cables are required; most states also require a breakaway system on braked trailers.','Working tail, brake and turn lights plus a rear license plate light on the trailer.','Mirrors that give a clear view at least about 200 ft behind; add extensions if the trailer is wider than the truck.','Maximum width is generally 8.5 ft (102 in); combined length is commonly limited to around 65 ft. Wider or longer needs a permit.','Riding in a towed travel trailer is prohibited in most states; a few allow it in fifth wheels with conditions.','Heavy non-commercial combinations (over 26,000 lb GCWR with a trailer over 10,000 lb) need a Class A or special license in some states, and a CDL for commercial use.'];
function lawTable(){return`<details style="margin-top:16px"><summary>All 50 states: trailer brake thresholds and towing speed notes</summary><div class="scroll"><table class="stack"><thead><tr><th>State</th><th>Trailer brakes required at</th><th>Towing speed</th><th>Notes</th></tr></thead><tbody>${Object.keys(NAMES).map(k=>`<tr><td>${NAMES[k]}</td><td>${lawTxt(k)}</td><td>${SPD[k]||'Posted'}</td><td>${NOTE[k]||''}</td></tr>`).join('')}</tbody></table></div></details>`}
['rFrom','rVia','rTo','rMph','rMpg'].forEach((id,i)=>{const k=['from','via','to','mph','mpg'][i];$('#'+id).oninput=e=>{S.route[k]=i>2?(+e.target.value||0):e.target.value;save()}});
$('#rGo').onclick=()=>{renderRoute();renderRent()};['rFrom','rVia','rTo'].forEach(id=>$('#'+id).addEventListener('keydown',e=>{if(e.key==='Enter')renderRoute()}));

