const COL=[[255,138,61],[74,168,224],[215,215,220],[123,224,106],[255,201,40]];let cur=3,raf;
const mix=(a,v)=>{const i=Math.min(3,Math.floor(v)),f=v-i;return a(i)*(1-f)+a(i+1)*f};
const SHAPE=[t=>40*(1+.17*Math.cos(4*t)),t=>36/Math.hypot(Math.cos(t)*.8,Math.sin(t)*1.1),t=>36/Math.pow(Math.cos(t)**6+Math.sin(t)**6,1/6),()=>43,t=>42*(1+.1*Math.cos(8*t))];
function paint(v){const $=i=>document.getElementById(i);if(!$("blob"))return;
 const c=`rgb(${[0,1,2].map(j=>Math.round(mix(i=>COL[i][j],v)))})`,pt=n=>{const t=n/72*6.283,r=mix(i=>SHAPE[i](t),v);return(50+r*Math.cos(t)).toFixed(1)+","+(50+r*Math.sin(t)).toFixed(1)};
 $("blob").setAttribute("d","M"+[...Array(72)].map((_,n)=>pt(n)).join("L")+"Z");$("blob").setAttribute("fill",c);
 const y=72-v*3.2;$("mouth").setAttribute("d",`M35 ${y}Q50 ${54+v*9} 65 ${y}`);
 $("ticks").setAttribute("transform",`rotate(${(2-v)*24} 150 190)`);$("label").textContent=MOODS[Math.round(v)][0];$("over").style.setProperty("--k",c)}
function glide(to){cancelAnimationFrame(raf);const step=()=>{cur+=(to-cur)*.18;if(Math.abs(to-cur)<.01)cur=to;paint(cur);if(cur!=to)raf=requestAnimationFrame(step)};step()}
moodView=()=>{const ticks=[...Array(61)].map((_,i)=>`<path d="M150 ${i%10?38:30}V54" transform="rotate(${(i-30)*4.8} 150 190)"/>`).join("");
 overlay(`<div class="mu">How are you feeling?</div><svg class="morph" viewBox="0 0 100 100"><path id="blob"/><g stroke="#111" stroke-width="6" stroke-linecap="round" fill="none"><path class="eye" d="M38 39v8"/><path class="eye" d="M62 39v8"/><path id="mouth"/></g></svg><h1 id="label"></h1><div class="dial"><svg style="width:100%;pointer-events:none" viewBox="0 0 300 80" role="slider" aria-label="Drag to set mood" tabindex="0"><g id="ticks" stroke="#777" stroke-width="2">${ticks}</g><path d="M150 14v46" stroke="var(--k)" stroke-width="4"/></svg></div><div class="tags">${MOODS.map((m,i)=>`<button data-m="${i}">${m[0]}</button>`).join("")}</div><div class="mu">Drag the dial</div><div class="tags">${TAGS.map(t=>`<button data-tag="${t}" class="${draft.tags.includes(t)?"on":""}">${t}</button>`).join("")}</div><input id="note" aria-label="Note" placeholder="Add a few thoughts" value="${esc(draft.note)}"><button class="white" data-fx="save">Complete check-in</button><button class="white" data-fx="shut" style="background:none;color:#aaa">Close</button>`,"#7be06a");
 cur=draft.v;paint(cur);const d=document.querySelector(".dial");let x0=null,v0;
 d.onpointerdown=e=>{cancelAnimationFrame(raf);x0=e.clientX;v0=cur;d.setPointerCapture(e.pointerId)};
 d.onpointermove=e=>{if(x0===null)return;cur=Math.max(0,Math.min(4,v0+(x0-e.clientX)/55));paint(cur)};
 d.onpointerup=d.onpointercancel=()=>{x0=null;draft.v=Math.round(cur);navigator.vibrate?.(15);glide(draft.v)};
 document.querySelectorAll?.("[data-m]").forEach(b=>b.onclick=()=>{draft.v=+b.dataset.m;glide(draft.v)});d.ontouchmove=e=>e.preventDefault();d.onkeydown=e=>{const s={ArrowLeft:-1,ArrowRight:1}[e.key];if(s){draft.v=Math.max(0,Math.min(4,draft.v+s));glide(draft.v)}}};
const SLIDES=[["Tick your day","Tap a habit when it’s done. You can fix yesterday, never the future.",[["20-min walk","#4fd1a5"],["Reading","#ff5c8a"],["Depth work","#ffc83d"]]],
["Breathe and focus","Press the middle button, pick 5 minutes or more and stay on the screen.",[["In for 4 seconds","#8f8cff"],["Out for 6 seconds","#8f8cff"],["Meditate ticks itself","#4fd1a5"]]],
["Notice your mood","Drag the dial once a day and watch your month take shape.",4],
["See how far you’ve come","Streaks, grids and a leaderboard with your friends.",[["1. You","#ffc83d"],["2. Your friend","#cfd3e0"],["3. Another friend","#d99a6c"]]]];
const screen=document.createElement("div");screen.className="screen";let n=0;
const ART=["circle-check-big","brain","smile","trophy"],HUE=["#1f7a63","#4b45b5","#a3541c","#8a2f6b"];
function slide(){const[t,p,v]=SLIDES[n];screen.style.setProperty("--k",HUE[n]);screen.innerHTML=`<div class="bars">${SLIDES.map((_,i)=>`<i class="${i<=n?"f":""}"></i>`).join("")}</div><div class="hero"><em></em><em></em><em></em>${v.map?`<i data-lucide="${ART[n]}"></i>`:face(v)}</div><h1>${t}</h1><p>${p}</p><div class="chipsx">${v.map?v.map(([a,c],i)=>`<p style="--c:${c};animation-delay:${.3+i*.18}s">${a}</p>`).join(""):""}</div><button class="white" data-i="next">${n<3?"Next":"Let’s begin"}</button><button data-i="skip" style="background:none">Skip</button>`;window.lucide?.createIcons()}
let tx=0;screen.ontouchstart=e=>tx=e.touches[0].clientX;screen.ontouchend=e=>{const dx=e.changedTouches[0].clientX-tx;if(Math.abs(dx)>60&&screen.querySelector(".hero")){n=Math.max(0,Math.min(3,n+(dx<0?1:-1)));slide()}};
function ask(){screen.innerHTML=`<div class="pals">${[0,2,4].map(face).join("")}</div><h1>What should we call you?</h1><input id="who" aria-label="Your name" placeholder="Your name" maxlength="20"><input id="code" type="password" aria-label="Passcode" placeholder="Leaderboard passcode (optional)"><div class="mu">To join the leaderboard, use the nickname and passcode your organiser gave you.</div><button class="blue" data-i="done">Enter Habitz</button>`}
const close=()=>{screen.classList.add("bye");setTimeout(()=>screen.remove(),500)};
screen.onclick=e=>{const i=e.target.closest("button")?.dataset.i;if(i=="next"){++n<SLIDES.length?slide():ask()}else if(i=="skip")ask();
 else if(i=="done"){const name=document.getElementById("who").value.trim();if(!name)return document.getElementById("who").focus();S.name=name;S.pass=document.getElementById("code").value;save();render();close()}};
function splash(){screen.className="screen brand";screen.innerHTML=`<b class="wipe"></b><b class="wipe w2"></b><svg class="swirl" viewBox="0 0 100 100"><path d="M20 62Q48 100 88 74M46 30Q70 46 72 68"/></svg><div class="lockup" aria-label="Habitz"><div class="mark"><i class="drop"></i><svg viewBox="0 0 64 64"><path d="M17 34l10 10 20-22"/></svg></div><div class="word">${[..."habitz"].map((c,i)=>`<span style="animation-delay:${2.5+i*.09}s">${c}</span>`).join("")}</div></div>`;document.body.append(screen);
 let gone=0;const go=()=>{if(gone++)return;if(S.name)close();else{screen.className="screen";slide()}};screen.addEventListener?.("pointerup",go,{once:true});Promise.resolve(document.fonts?.ready).then(()=>setTimeout(go,4300))}
document.addEventListener("click",e=>{if(e.target.closest?.("#tour")){n=0;screen.className="screen";document.body.append(screen);slide()}});
const withTour=render;render=()=>{withTour();if(tab=="me"&&S.name)app.insertAdjacentHTML?.("beforeend",'<button id="tour" class="blue">Replay the tour</button>')};
setTimeout(()=>document.getElementById("cover")?.remove(),60);
let waves;
function sound(){try{const b=AC.createBuffer(1,AC.sampleRate*4,AC.sampleRate),x=b.getChannelData(0);let l=0;for(let i=0;i<x.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;x[i]=l*3}
 const src=AC.createBufferSource(),g=AC.createGain(),o=AC.createOscillator(),depth=AC.createGain();src.buffer=b;src.loop=true;g.gain.value=.16;o.frequency.value=1/16;depth.gain.value=.1;o.connect(depth).connect(g.gain);src.connect(g).connect(AC.destination);src.start();o.start();waves={src,o}}catch{}}
const quiet=()=>{try{waves.src.stop();waves.o.stop()}catch{}waves=null};
const baseBegin=begin;begin=async()=>{await baseBegin();if(T){quiet();sound()}};
const baseStop=stop;stop=t=>{quiet();baseStop(t)};
const PHASE=["Inhale","Hold","Exhale","Hold"];let looping=0;
function draw(){const c=document.getElementById("box");if(!T||!c){looping=0;return}requestAnimationFrame(draw);
 const t=Math.max(0,mins*60-(T.end-Date.now())/1000),p=Math.floor(t/4)%4,u=t%4/4,g=c.getContext("2d"),W=360,DX=52,DY=34;
 const hold=p%2==1,done=Math.floor(t/16)*8+(p>1?4:0),hop=hold?u*4:0,s=done+hop,n=Math.floor(s),f=s-n,ease=f<.65?f/.65:1;
 const X=k=>{const m=((k%8)+8)%8;return W/2+((m<=4?m:8-m)-2)*DX},Y0=k=>-k*DY;
 const bx=X(n)+(X(n+1)-X(n))*ease,by=Y0(n)-DY*ease,cam=by-230,arc=hold?Math.sin(ease*Math.PI)*34:0;
 g.clearRect(0,0,W,440);
 for(let k=n-7;k<n+10;k++){g.fillStyle=hold&&k==n+(ease==1?0:1)?"#12b0f5":"#ffffff1c";g.beginPath();g.roundRect?.(X(k)-24,Y0(k)-cam+14,48,15,5);g.fill()}
 const cup=(k,color,turn)=>{g.save();g.translate(X(k),Y0(k)-cam);g.rotate(turn);g.strokeStyle=color;g.lineWidth=15;g.beginPath();g.arc(0,0,19,0,Math.PI);g.stroke();g.restore()};
 const q=u*u*(3-2*u);
 if(hold){cup(done,"#ffffff22",0);cup(done+4,"#f26b05",0)}else cup(done,"#f26b05",(p?-1:1)*q*Math.PI/2);
 g.fillStyle="#f9d508";g.beginPath();g.arc(bx,by-cam-arc,12,0,7);g.fill();
 const l=document.getElementById("phase");if(l.textContent!=PHASE[p]){l.textContent=PHASE[p];navigator.vibrate?.(20)}}
const beforeZen=render;render=()=>{beforeZen();if(!T)return;app.className="";
 app.innerHTML=`<div class="zen"><h1 id="phase" aria-live="polite">Inhale</h1><div class="mu">4 seconds</div><canvas id="box" width="360" height="440"></canvas><div id="clock">${mins}:00</div><button id="stop">End without saving</button></div>`;
 if(!looping){looping=1;requestAnimationFrame(draw)}};
splash();
