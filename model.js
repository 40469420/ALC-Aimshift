// Rows are yaw, pitch, extra yaw, extra pitch, ramp time and delay (percent).
// Community-extracted LookSensitivity and LookSensitivity_zoomed, not Titan tables.
const Aim = (() => {
  const presets = {
    hip: [[50,50,60,0,50,5],[80,50,150,120,30,0],[160,120,220,0,33,0],
      [240,200,220,0,30,0],[380,240,0,0,0,0],[450,300,0,0,0,0],[500,500,0,0,0,0],[500,500,0,0,0,0]],
    ads: [[35,35,20,0,50,5],[60,50,35,35,50,0],[110,75,30,30,100,25],
      [150,80,0,0,0,0],[200,90,0,0,0,0],[450,300,0,0,0,0],[500,500,0,0,0,0],[500,500,0,0,0,0]]
  };
  const clamp = (v, lo=0, hi=1) => Math.min(hi, Math.max(lo,v));
  const mix = (a,b,t) => a+(b-a)*t;
  const clean = n => Math.round(n*1e6)/1e6;
  function profile(mode,sens){
    const s=clamp(sens,1,8), i=Math.min(6,Math.floor(s)-1), rows=presets[mode];
    const a=rows[i], b=rows[i+1], f=s-1-i;
    if(!f || f===1) return [...(f ? b : a)];
    // Timing is irrelevant at an endpoint with no boost. Preserve the active
    // endpoint's ramp shape while its amplitude tapers to zero.
    return a.map((x,k)=> k>=4 && !(b[2]||b[3]) ? x :
      k>=4 && !(a[2]||a[3]) ? b[k] : clean(mix(x,b[k],f)));
  }
  function closest(mode,current){
    const rows=presets[mode];
    let best={error:Infinity};
    for(let i=0;i<6;i++){
      const w=[0,1].map(k=>1/Math.max(1,current[k]));
      const d=w.map((v,k)=>(rows[i+1][k]-rows[i][k])*v);
      const r=w.map((v,k)=>(current[k]-rows[i][k])*v);
      const dot=(u,v)=>u[0]*v[0]+u[1]*v[1];
      const t=clamp(dot(r,d)/dot(d,d));
      const error=Math.hypot(r[0]-t*d[0],r[1]-t*d[1]);
      if(error<best.error) best={value:clean(i+1+t),error};
    }
    return best;
  }
  function response(input,[dz,outer,curve]){
    const x=clamp((input-dz)/(100-outer-dz)), k=Math.floor(curve/10);
    return mix(x**(1+k),x**(2+k),curve/10-k);
  }
  // Acceleration control points from accelcurve.txt. This is an estimate.
  function full(t,row,axis){
    const [,, , ,ramp,delay]=row;
    const f=t<delay*10 ? 0 : ramp===0 ? 1 : clamp((t-delay*10)/(ramp*10));
    const boost=f<=.3 ? f*.5 : f<=.6 ? .15+(f-.3)*.25/.3 : .4+(f-.6)*1.5;
    return row[axis]+row[axis+2]*boost;
  }
  return {profile,closest,clamp,clean,response,full};
})();
if(typeof module!=='undefined') module.exports=Aim;
