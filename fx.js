const MOODS=[["Rough","#ff8a3d"],["Not my best","#4aa8e0"],["Okay","#d7d7dc"],["Pretty good","#7be06a"],["Very good","#ffc928"]];
const TAGS=["Working","Learning","Creating","Moving","Home","Outside","Family","Friends"];
S.moods||={};let draft=null,lastView="";
function face(v){const c=MOODS[v][1],shape=['<path d="M20 12q30 14 60 0q-14 38 0 76q-30-14-60 0q14-38 0-76Z"/>','<ellipse cx="50" cy="50" rx="46" ry="36"/>','<rect x="12" y="12" width="76" height="76" rx="22"/>','<circle cx="50" cy="50" r="43"/>','<path d="M50 4l13 14 19-1-1 19 15 14-15 14 1 19-19-1-13 14-13-14-19 1 1-19L4 50l15-14-1-19 19 1Z"/>'][v];
 return`<svg class="face" viewBox="0 0 100 100" aria-hidden="true"><g fill="${c}">${shape}</g><g stroke="#111" stroke-width="6" stroke-linecap="round" fill="none"><path d="M38 38v8M62 38v8M34 ${[72,69,66,61,59][v]}Q50 ${[56,62,66,78,86][v]} 66 ${[72,69,66,61,59][v]}"/></g></svg>`}
const days=n=>[...Array(n)].map((_,i)=>new Date(Y,today.getMonth(),today.getDate()-n+1+i));
const grid=id=>`<div class="dots">${days(70).map(x=>`<i class="${S.D[dk(x)]?.[id]?"f":""}"></i>`).join("")}</div>`;
function burst(x,y,c){for(let i=0;i<18;i++){const p=document.createElement("i"),a=i/18*6.28,r=40+Math.random()*60;p.className="spark";p.style.cssText=`left:${x}px;top:${y}px;background:${c}`;document.body.append(p);p.animate?.([{},{transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r}px) scale(0)`}],{duration:700,easing:"ease-out",fill:"forwards"});setTimeout(()=>p.remove(),720)}}
function overlay(html,color){let o=document.getElementById("over");if(!o){o=document.createElement("div");o.id="over";o.className="over";document.body.append(o)}o.style.setProperty("--k",color);o.innerHTML=html;window.lucide?.createIcons()}
const shut=()=>document.getElementById("over")?.remove();
function moodView(){const[n,c]=MOODS[draft.v];overlay(`<div class="mu">How are you feeling?</div>${face(draft.v)}<h1>${n}</h1><input id="dial" type="range" min="0" max="4" value="${draft.v}" aria-label="Mood"><div class="tags">${TAGS.map(t=>`<button data-tag="${t}" class="${draft.tags.includes(t)?"on":""}">${t}</button>`).join("")}</div><input id="note" placeholder="Add a few thoughts" aria-label="Note" value="${esc(draft.note)}"><button class="white" data-fx="save">Complete check-in</button><button class="white" data-fx="shut" style="background:none;color:#aaa">Close</button>`,c)}
function detail(id){const[,c]=INFO[id],name=AREAS.flatMap(a=>a[3]).find(h=>h[0]==id)[1];let run=0,best=0,total=0;for(let x=new Date(start);x<=today;x.setDate(x.getDate()+1)){const on=S.D[dk(x)]?.[id];if(on){total++;run++}else if(dk(x)!=dk(today))run=0;best=Math.max(best,run)}
 const last=days(30).filter(x=>S.D[dk(x)]?.[id]).length;
 overlay(`<h1>${name}</h1><div class="card">${grid(id)}</div><div class="tiles" style="margin-top:10px">${[["Streak",run],["Longest",best],["Check-ins",total],["Last 30 days",Math.round(last/.3)+"%"]].map(([l,v])=>`<div class="card tile">${l}<div class="big" style="color:${c}">${v}</div></div>`).join("")}</div><button class="white" data-fx="shut">Close</button>`,c)}
function enhance(){const view=S.name&&!T?tab:"";app.className=view!=lastView?"in":"";lastView=view;
 const svg=app.querySelector?.(".scene");if(svg){const n=daily(dk(sel)),night=now().getHours()>17||now().getHours()<6;let s="";
  if(night)for(let i=0;i<22;i++)s+=`<circle class="star" style="animation-delay:${i%7*.3}s" cx="${i*67%397}" cy="${i*29%62}" r="1.3" fill="#fff"/>`;
  for(let i=0;i<n;i++){const x=80+i*29,y=128+i%3*6;s+=`<g class="grow"><path d="M${x} ${y}v12" stroke="#4fd1a5" stroke-width="2"/><circle cx="${x}" cy="${y}" r="5" fill="${INFO[Object.keys(INFO)[i]][1]}"/></g>`}
  svg.insertAdjacentHTML("beforeend",s)}
 if(view=="today"){const m=S.moods[dk(sel)],v=m?m.v:3;app.querySelector?.(".sheet")?.insertAdjacentHTML("afterbegin",`<button class="moodcard" data-fx="mood" style="--k:${MOODS[v][1]}">${face(v)}<span><b>${m?MOODS[v][0]:"Check in your mood"}</b><br><span class="mu">${m?esc(m.tags.join(", ")||m.note||"Logged"):"Takes ten seconds"}</span></span></button>`)}
 if(view=="stats"){const pts=days(7).map((x,i)=>({x:20+i*56,m:S.moods[dk(x)],d:x.getDate()})),on=pts.filter(p=>p.m),logs=Object.values(S.moods);
  const year=[];for(let x=new Date(start);x<=end;x.setDate(x.getDate()+1)){const k=dk(x),mo=S.moods[k],c=daily(k);year.push(`<i style="${mo?"background:"+MOODS[mo.v][1]:c?`background:rgba(123,224,106,${.2+c/10})`:""}"></i>`)}
  app.insertAdjacentHTML?.("beforeend",`<h2>Habits</h2><div class="tiles">${Object.keys(INFO).filter(i=>i!="ai").map((id,i)=>`<button class="tile" data-habit="${id}" style="--k:${INFO[id][1]};animation-delay:${i*.07}s"><b>${AREAS.flatMap(a=>a[3]).find(h=>h[0]==id)[1]}</b>${grid(id)}</button>`).join("")}</div>
  <h2>Mood this week</h2><div class="card">${on.length?`<svg viewBox="0 0 376 130" width="100%"><polyline class="line" points="${on.map(p=>p.x+","+(95-p.m.v*20)).join(" ")}"/>${pts.map(p=>`${p.m?`<circle cx="${p.x}" cy="${95-p.m.v*20}" r="6" fill="${MOODS[p.m.v][1]}"/>`:""}<text x="${p.x}" y="124" fill="#888" font-size="11" text-anchor="middle">${p.d}</text>`).join("")}</svg>`:"Check in your mood to draw your first line."}</div>
  <h2>${Y} recap</h2><div class="card"><div class="dots year">${year.join("")}</div><div class="row" style="margin-top:14px"><span>${logs.length} mood logs</span>${logs.length?`<span style="width:44px">${face(Math.round(logs.reduce((a,l)=>a+l.v,0)/logs.length))}</span>`:""}</div><button class="white" data-fx="share">Share my recap</button></div>`)}
 window.lucide?.createIcons()}
const baseRender=render;render=()=>{baseRender();enhance()};
const baseClick=document.onclick;
document.onclick=e=>{const b=e.target.closest("button");
 if(b){const x=b.dataset;
  if(x.fx=="mood"){if(!canEdit()||dk(sel)!=dk(today))return;const m=S.moods[dk(today)];draft=m?{...m,tags:[...m.tags]}:{v:3,tags:[],note:""};return moodView()}
  if(x.tag){const i=draft.tags.indexOf(x.tag);i<0?draft.tags.push(x.tag):draft.tags.splice(i,1);return moodView()}
  if(x.fx=="save"){if(dk(now())==dk(today)&&!rolled){S.moods[dk(today)]=draft;save();burst(innerWidth/2,200,MOODS[draft.v][1])}shut();return render()}
  if(x.fx=="shut")return shut();
  if(x.habit)return detail(x.habit);
  if(x.fx=="share"){const text=`My ${Y} on Habitz: ${pc(year())} year score, ${stats().best}-day best streak.`;navigator.share?navigator.share({text}).catch(()=>{}):navigator.clipboard?.writeText(text);b.textContent=navigator.share?"Share my recap":"Copied";return}}
 const id=b?.dataset.h,was=id&&has(sel.getMonth(),sel.getDate(),id);baseClick(e);
 if(id&&!was&&has(sel.getMonth(),sel.getDate(),id))burst(e.clientX,e.clientY,INFO[id][1])};
document.addEventListener("input",e=>{if(e.target.id=="note")draft.note=e.target.value;if(e.target.id=="dial"){draft.v=+e.target.value;moodView();document.getElementById("dial").focus()}});
document.addEventListener("click",e=>{if(e.target.closest?.(".scene"))burst(e.clientX,e.clientY,"#ffd9a0")});
render();
