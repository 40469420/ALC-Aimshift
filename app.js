'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const names={hip:'Hipfire',ads:'ADS',shared:'Shared'};
const specs={shared:[['Deadzone',30,'%'],['Outer threshold',30,'%',1],['Response curve',30,'']],
 speed:[['Yaw speed',500,''],['Pitch speed',500,''],['Turning extra yaw',250,''],['Turning extra pitch',250,''],['Ramp-up time',100,'%'],['Ramp-up delay',100,'%']]};
const fields=k=>k==='shared'?specs.shared:specs.speed;
const keys=['shared','hip','ads'];
const fmt=(n,d=2)=>String(+n.toFixed(d)), signed=n=>(n>0?'+':'')+fmt(n);
let base,state,mode='hip',axis=0,view='stick',undo=null,timer;
for(const k of ['hip','ads']){
  $('#'+k).innerHTML=Array.from({length:8},(_,i)=>'<option>'+(i+1)+'</option>').join('');
  $('#'+k).value=k==='hip'?4:3;
  if(k==='ads')$('#numbers').insertAdjacentHTML('beforeend','<b>–</b>');
  $('#numbers').insertAdjacentHTML('beforeend','<div class="read"><button aria-label="Decrease '+names[k]+' by 0.1" id="minus'+k+'">−</button><div class="digits"><label for="sens'+k+'">'+names[k]+'</label><input type="text" inputmode="decimal" autocomplete="off" id="sens'+k+'" aria-label="'+names[k]+' equivalent sensitivity" maxlength="5"></div><button aria-label="Increase '+names[k]+' by 0.1" id="plus'+k+'">+</button></div>');
  const input=$('#sens'+k);
  function setSens(n){
    if(!Number.isFinite(n)){render();return}
    const value=Aim.clamp(Math.round(n*100)/100,1,7);
    state[k]=Aim.profile(k,value);setMode(k);
  }
  function step(dir){
    const s=Aim.closest(k,state[k]).value;
    setSens(Math.round(s*10+dir)/10);
  }
  $('#minus'+k).onclick=()=>step(-1);
  $('#plus'+k).onclick=()=>step(1);
  input.onfocus=()=>input.select();
  input.onchange=()=>{if(input.value.trim())setSens(Number(input.value.replace(',','.')));else render()};
  input.onkeydown=e=>{
    if(e.key==='Enter')input.blur();
    if(e.key==='Escape'){render();input.blur()}
    if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();step(e.key==='ArrowUp'?1:-1)}
  };
}
function reference(){return {hip:Aim.profile('hip',+$('#hip').value),ads:Aim.profile('ads',+$('#ads').value),shared:[+$('#dead').value,2,+$('#curve').value]}}
function presetName(){return $('#hip').value+'–'+$('#ads').value+' '+$('#curve').selectedOptions[0].text}
function toast(msg,old){
  clearTimeout(timer);undo=old;$('#toast span').textContent=msg;$('#undo').hidden=!old;$('#toast').hidden=false;
  timer=setTimeout(()=>{$('#toast').hidden=true;undo=null},5200)
}
$('#undo').onclick=()=>{if(undo){state=undo;render();toast('Previous settings restored')}};
base=reference();state=structuredClone(base);
for(const sel of all('.fields select'))sel.onchange=()=>{base=reference();render();toast('Reference updated. Load preset to replace your sliders.')};
$('#load').onclick=$('#restore').onclick=()=>{
  const old=state;state=structuredClone(base);render();toast(presetName()+' loaded',old)
};
function build(parent,key){
  parent.replaceChildren();
  fields(key).forEach(([name,max,unit,min=0],i)=>{
    const row=document.createElement('div'), id=key+i;
    row.className='row';row.dataset.key=key;row.dataset.idx=i;
    const label=names[key]+' '+name;
    row.innerHTML='<div><label for="num'+id+'">'+name+'</label><button class="delta" aria-label="Reset '+label+' to reference"></button></div>'+
      '<div class="track"><i></i><input type="range" aria-label="'+label+' slider" min="'+min+'" max="'+max+'" step="1"></div>'+
      '<div class="box '+(unit?'pct':'')+'"><input type="number" inputmode="decimal" step="any" min="'+min+'" max="'+max+'" id="num'+id+'" aria-label="'+label+'"></div>';
    const [range,num]=row.querySelectorAll('input');
    const set=n=>{state[key][i]=Aim.clamp(Math.round(n*100)/100,min,max);render()};
    range.oninput=()=>set(Math.round(+range.value));
    range.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();set(state[key][i]+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1))
      }
    };
    num.oninput=()=>{if(num.value!==''&&+num.value>=min&&+num.value<=max){state[key][i]=Aim.clean(Math.round(+num.value*100)/100);render(num)}};
    num.onchange=num.onblur=()=>{if(num.value==='')render();else set(+num.value)};
    num.onkeydown=e=>{if(e.key==='Enter')num.blur();if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();set(state[key][i]+(e.key==='ArrowUp'?1:-1))}};
    row.querySelector('button').onclick=()=>set(base[key][i]);
    parent.append(row)
  })
}
function setMode(k){mode=k;build($('#specific'),k);render()}
function render(skip){
  for(const row of all('.row')){
    const {key,idx}=row.dataset;
    const value=state[key][idx],original=base[key][idx],d=Aim.clean(value-original);
    const [range,num]=row.querySelectorAll('input'), track=row.querySelector('.track');
    if(num!==skip)num.value=fmt(value);
    range.step='any';range.value=value;range.setAttribute('aria-valuetext',fmt(value)+fields(key)[idx][2]);
    const position=x=>{const p=(x-range.min)/(range.max-range.min);return 'calc('+p*100+'% + '+(8-16*p)+'px)'};
    track.style.setProperty('--mark',position(original));track.style.setProperty('--fill',position(value));
    row.classList.toggle('changed',!!d);
    const btn=row.querySelector('button');btn.hidden=!d;
    btn.textContent=signed(d)+(fields(key)[idx][2]?' pp':'');
    btn.title='Reset to '+fmt(original)+fields(key)[idx][2];
  }
  const count=keys.reduce((sum,k)=>sum+state[k].filter((v,i)=>v!==base[k][i]).length,0);
  $('#count').textContent=count?count+' changed':'';
  let sharedMax=false;
  for(const k of ['hip','ads']){
    const result=Aim.closest(k,state[k]),s=result.value, input=$('#sens'+k);
    const label=s===7?'7/8':Number.isInteger(Math.round(s*100)/10)?s.toFixed(1):s.toFixed(2);
    input.value=label;input.classList.toggle('long',label.length>3);
    input.title='Base-speed estimate. Enter a value from 1 to 7. Presets 7 and 8 share speeds.';
    $('#minus'+k).disabled=s<=1;$('#plus'+k).disabled=s>=7;
    sharedMax=sharedMax||s===7;
  }
  $('#status').innerHTML=count?'<strong>'+count+' edit'+(count===1?'':'s')+'</strong> from '+presetName()+' · Base speed estimate':'<svg class="icon"><use href="#check"/></svg> Matches '+presetName()+' preset';
  if(sharedMax)$('#status').append(' · 7/8 share speeds');
  for(const [key,value] of Object.entries({mode,axis,view})){
    for(const b of all('[data-'+key+']'))b.setAttribute('aria-pressed',String(b.dataset[key]===String(value)));
  }
  $('#viewmode').textContent=names[mode];
  const rows=[['Base yaw',0],['Base pitch',1],['Max yaw',0,true],['Max pitch',1,true]];
  let out='<table><thead><tr><th>'+names[mode]+'</th><th>Preset</th><th>Custom</th><th>Change</th></tr></thead><tbody>';
  for(const [label,i,boost] of rows){
    const calc=o=>o[mode][i]+(boost?o[mode][i+2]:0);
    const a=calc(base),b=calc(state),d=Aim.clean(b-a);
    out+='<tr><td>'+label+'</td><td>'+fmt(a)+'</td><td>'+fmt(b)+'</td><td class="'+(!d?'same':'')+'">'+signed(d/a*100)+'%</td></tr>'
  }
  $('#compare').innerHTML=out+'</tbody></table>';
  draw();
}
for(const b of all('[data-mode]'))b.onclick=()=>setMode(b.dataset.mode);
for(const b of all('[data-axis]'))b.onclick=()=>{axis=+b.dataset.axis;render()};
for(const b of all('[data-view]'))b.onclick=()=>{view=b.dataset.view;render()};
function art(){
  let lines='';
  for(let i=0;i<41;i++){
    const t=i/40,y=40+160*t;
    lines+='<path d="M '+(295+135*t)+' -10 C '+(520-170*t)+' '+(36+46*t)+' '+(206+251*t)+' '+(72+94*t)+' '+(347+112*t)+' '+(139+53*t)+' S 600 '+(y-139)+' 576 '+y+'" stroke="hsl('+(10+t*13)+' 100% '+(50+t*10)+'%)" stroke-opacity="'+(.42+t*.5)+'" fill="none" stroke-width="1.15"/>'
  }
  $('#waves').innerHTML='<defs><linearGradient id="fade"><stop offset=".58" stop-color="white" stop-opacity="0"/><stop offset=".9" stop-color="white"/></linearGradient><mask id="artmask"><rect width="500" height="200" fill="url(#fade)"/></mask></defs><g mask="url(#artmask)">'+lines+'</g>';
}
const plot=$('#plot'),canvas=$('#canvas'),hint=$('#hint');
let inspect=null;
function draw(){
  const w=plot.clientWidth,h=plot.clientHeight,l=36,r=w-14,t=12,b=h-25;
  if(w<100)return;
  const ramp=view==='time', domain=ramp?2000:100;
  plot.setAttribute('aria-valuemax',domain);
  plot.setAttribute('aria-valuenow',Math.round((inspect??.5)*domain));
  $('#xlabel').textContent=ramp?'Time at full stick (seconds)':'Stick input (%)';
  const calc=(o,p)=>ramp?Aim.full(p*domain,o[mode],axis):Aim.response(p*100,o.shared)*o[mode][axis];
  const peak=Math.max(calc(base,1),calc(state,1));
  const step=[5,10,15,20,25,30,35,40,45,50,60,70,80,90,100,120,125,150,175,200].find(n=>n*4>=peak)||200;
  const X=p=>l+p*(r-l),Y=v=>b-(v/(step*4))*(b-t);
  let s='<defs><linearGradient id="shade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ff6434" stop-opacity=".24"/><stop offset="1" stop-color="#ff6434" stop-opacity=".025"/></linearGradient></defs>';
  for(let i=0;i<=4;i++){
    let x=X(i/4),y=Y(i*step);
    s+='<path d="M'+l+' '+y+'H'+r+' M'+x+' '+b+'V'+t+'" stroke="#e5e5e4" stroke-dasharray="3 4"/><g font-size="12" fill="#73767a"><text x="'+(l-10)+'" y="'+(y+4)+'" text-anchor="end">'+step*i+'</text><text x="'+x+'" y="'+(b+19)+'" text-anchor="middle">'+(ramp?(i/2).toFixed(1):i*25)+'</text></g>'
  }
  function path(o){
    const pts=Array.from({length:101},(_,i)=>i/100);
    if(ramp){const row=o[mode];for(const f of [0,.3,.6,1])pts.push((row[5]+f*row[4])/200);if(row[4]===0&&row[5]>0)pts.push((row[5]-.00001)/200)}
    else pts.push(o.shared[0]/100,1-o.shared[1]/100);
    return 'M'+pts.sort((a,b)=>a-b).map(p=>X(p).toFixed(2)+' '+Y(calc(o,p)).toFixed(2)).join(' L')
  }
  const live=path(state);
  s+='<path d="'+live+' L'+r+' '+b+' H'+l+' Z" fill="url(#shade)"/><path d="'+live+'" fill="none" stroke="#ff5729" stroke-width="3.6" stroke-linejoin="round"/><path d="'+path(base)+'" fill="none" stroke="#4c4e54" stroke-width="1.8" stroke-dasharray="5 5"/>';
  const p=inspect??.5,x=X(p),a=calc(base,p),v=calc(state,p);
  plot.setAttribute('aria-valuetext',(ramp?fmt(p*2)+' seconds':fmt(p*100)+'% stick')+', custom '+fmt(v)+', reference '+fmt(a));
  s+='<path d="M'+x+' '+t+'V'+b+'" stroke="#abacae" stroke-dasharray="4 4"/><circle cx="'+x+'" cy="'+Y(a)+'" r="4" fill="#55575a" stroke="white"/><circle cx="'+x+'" cy="'+Y(v)+'" r="5.5" fill="#ff5729" stroke="white" stroke-width="2"/>';
  canvas.innerHTML=s;
  hint.hidden=inspect===null;
  if(!hint.hidden){
    hint.innerHTML='<b>'+(ramp?fmt(p*2)+' seconds':fmt(p*100,1)+'% stick')+'</b><br>Custom '+fmt(v)+'<br>Preset '+fmt(a)+'<br>Change '+(a?signed((v-a)/a*100)+'%':signed(v)+' units');
    hint.style.left=Math.max(0,Math.min(x>w*.55?x-hint.offsetWidth-12:x+12,w-hint.offsetWidth))+'px'
  }
}
plot.onpointermove=plot.onpointerdown=e=>{inspect=Aim.clamp((e.clientX-plot.getBoundingClientRect().left-36)/(plot.clientWidth-50));draw()};
plot.onpointerleave=plot.onblur=()=>{inspect=null;draw()};
plot.onkeydown=e=>{if(e.key==='Escape')inspect=null;else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();inspect=Aim.clamp((inspect??.5)+(e.key==='ArrowLeft'?-.01:.01))}draw()};
new ResizeObserver(draw).observe(plot);
$('#method').onclick=$('#matchInfo').onclick=$('#explain').onclick=()=>$('#guide').showModal();
for(const b of all('.dismiss'))b.onclick=()=>b.closest('dialog').close();
$('#clipboard').onclick=async()=>{
  const txt=['Aimshift • Apex Legends ALC','Reference: '+presetName()+' / '+$('#dead').selectedOptions[0].text+' deadzone','Estimated base sensitivity: '+$('#senship').value+' – '+$('#sensads').value,...keys.map(k=>'\n'+names[k]+'\n'+fields(k).map(([label,,unit],i)=>label+': '+fmt(state[k][i])+unit).join('\n')),'\nDecimals are theoretical. Round to available in-game values.'].join('\n');
  try{await navigator.clipboard.writeText(txt);toast('ALC settings copied')}catch{$('textarea').value=txt;$('#fallback').showModal();$('textarea').select()}
};
art();build($('#global'),'shared');setMode('hip');
