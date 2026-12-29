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
 overlay(`<div class="mu">How are you feeling?</div><svg class="morph" viewBox="0 0 100 100"><path id="blob"/><g stroke="#111" stroke-width="6" stroke-linecap="round" fill="none"><path class="eye" d="M38 39v8"/><path class="eye" d="M62 39v8"/><path id="mouth"/></g></svg><h1 id="label"></h1><svg class="dial" viewBox="0 0 300 80" role="slider" aria-label="Drag to set mood" tabindex="0"><g id="ticks" stroke="#777" stroke-width="2">${ticks}</g><path d="M150 14v46" stroke="var(--k)" stroke-width="4"/></svg><div class="mu">Drag the dial</div><div class="tags">${TAGS.map(t=>`<button data-tag="${t}" class="${draft.tags.includes(t)?"on":""}">${t}</button>`).join("")}</div><input id="note" aria-label="Note" placeholder="Add a few thoughts" value="${esc(draft.note)}"><button class="white" data-fx="save">Complete check-in</button><button class="white" data-fx="shut" style="background:none;color:#aaa">Close</button>`,"#7be06a");
 cur=draft.v;paint(cur);const d=document.querySelector(".dial");let x0=null,v0;
 d.onpointerdown=e=>{cancelAnimationFrame(raf);x0=e.clientX;v0=cur;d.setPointerCapture(e.pointerId)};
 d.onpointermove=e=>{if(x0===null)return;cur=Math.max(0,Math.min(4,v0+(x0-e.clientX)/55));paint(cur)};
 d.onpointerup=d.onpointercancel=()=>{x0=null;draft.v=Math.round(cur);navigator.vibrate?.(15);glide(draft.v)};
 d.onkeydown=e=>{const s={ArrowLeft:-1,ArrowRight:1}[e.key];if(s){draft.v=Math.max(0,Math.min(4,draft.v+s));glide(draft.v)}}};
const SLIDES=[["Tick your day","Tap a habit when it’s done. You can fix yesterday, never the future.",[["20-min walk","#4fd1a5"],["Reading","#ff5c8a"],["Depth work","#ffc83d"]]],
["Breathe and focus","Press the middle button, pick 5 minutes or more and stay on the screen.",[["In for 4 seconds","#8f8cff"],["Out for 6 seconds","#8f8cff"],["Meditate ticks itself","#4fd1a5"]]],
["Notice your mood","Drag the dial once a day and watch your month take shape.",4],
["See how far you’ve come","Streaks, grids and a leaderboard with your friends.",[["1. You","#ffc83d"],["2. Your friend","#cfd3e0"],["3. Another friend","#d99a6c"]]]];
const screen=document.createElement("div");screen.className="screen";let n=0;
function slide(){const[t,p,v]=SLIDES[n];screen.innerHTML=`<div class="phone"><b>${t}</b>${v.map?v.map(([a,c])=>`<p style="--k:${c}">${a}</p>`).join(""):"<br><br>"+face(v)}</div><p>${p}</p><div class="mu">${n+1} of ${SLIDES.length}</div><button class="blue" data-i="next">${n<3?"Next":"Let’s begin"}</button><button data-i="skip" style="background:none">Skip</button>`}
function ask(){screen.innerHTML=`<div class="pals">${[0,2,4].map(face).join("")}</div><h1>What should we call you?</h1><input id="who" aria-label="Your name" placeholder="Your name" maxlength="20"><input id="code" type="password" aria-label="Passcode" placeholder="Leaderboard passcode (optional)"><div class="mu">To join the leaderboard, use the nickname and passcode your organiser gave you.</div><button class="blue" data-i="done">Enter Habitz</button>`}
const close=()=>{screen.classList.add("bye");setTimeout(()=>screen.remove(),500)};
screen.onclick=e=>{const i=e.target.closest("button")?.dataset.i;if(i=="next"){++n<SLIDES.length?slide():ask()}else if(i=="skip")ask();
 else if(i=="done"){const name=document.getElementById("who").value.trim();if(!name)return document.getElementById("who").focus();S.name=name;S.pass=document.getElementById("code").value;save();render();close()}};
function splash(){screen.innerHTML=`<div class="logo" aria-label="Habitz">${[..."Habitz"].map((c,i)=>`<span style="animation-delay:${i*.1}s">${c}</span>`).join("")}</div><div class="pals">${[0,1,2,3,4].map(face).join("")}</div><p class="mu">Small ticks. Big year.</p>`;document.body.append(screen);
 setTimeout(()=>S.name?close():slide(),2200)}
document.addEventListener("click",e=>{if(e.target.closest?.("#tour")){n=0;screen.className="screen";document.body.append(screen);slide()}});
const withTour=render;render=()=>{withTour();if(tab=="me"&&S.name)app.insertAdjacentHTML?.("beforeend",'<button id="tour" class="blue">Replay the tour</button>')};
splash();
