/* SAT 1.1. A pivot, a pair of cut amethysts and a champagne-metal sphere.
 * Geometry stays in object space for material shading, reflections and motion.
 * WebGL 1, no network, textures or external libraries. */
(function () {
  'use strict';
  const VS = `
    attribute vec3 p, n, center, tr;
    uniform vec4 pose;
    uniform float tilt, width, aspect, lift;
    varying vec3 eye, nor, pos;
    varying float mat;
    void main(){
      float yaw=pose.x, pitch=pose.y;
      vec3 toEye=vec3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
      vec3 right=vec3(cos(yaw),0.,-sin(yaw)), up=cross(toEye,right);
      float a=tr.x;
      mat2 local=mat2(cos(a),-sin(a),sin(a),cos(a));
      float angle=tr.y*tilt;
      mat2 rz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
      vec3 pt=p;
      pt.xz=local*pt.xz;
      pt+=center;
      pt.xy=rz*pt.xy;
      pt.y+=lift;
      vec3 view=toEye*pose.z-pt;
      vec3 v=vec3(dot(right,pt),dot(up,pt),dot(toEye,pt));
      float w=1.-v.z/pose.z;
      gl_Position=vec4(v.x*2./width,(v.y-pose.w)*2.*aspect/width,-v.z/10.,w);
      view.xy*=rz;
      view.xz*=local;
      eye=view; nor=n; pos=p; mat=tr.z;
    }
  `;
  const FS = `
    precision highp float;
    varying vec3 eye, nor, pos;
    varying float mat;
    float sat(float x){return clamp(x,0.,1.);}
    float sq(float x){return x*x;}
    float rect(float x, float a, float b, float f){return smoothstep(a-f,a+f,x)*(1.-smoothstep(b-f,b+f,x));}
    float disk(vec3 r, vec3 key, float size, float blur){
      return smoothstep(1.-size-blur,1.-size+blur,dot(r,normalize(key)));
    }
    // Lavender cyclorama, two softboxes and fine rim strip lights.
    vec3 studio(vec3 r,float blur) {
      float h = r.y+.14*r.x;
      vec3 light = mix(vec3(.22,.105,.36),vec3(.045,.023,.091),smoothstep(-1.,-.28,h));
      light+=vec3(.87,.68,.96)*sat(h+.19);
      light+=vec3(.34,.23,.51)*rect(h,-.69,-.38,.15);
      light+=vec3(.77,.58,.94)*rect(h,-.74,-.69,.035+blur);
      light+=vec3(.94,.78,.92)*disk(r,vec3(-.72,.62,.57),.12,.055+blur);
      light+=vec3(.93,.84,.94)*disk(r,vec3(.45,.81,-.49),.15,.072+blur);
      light+=vec3(1.,.78,.94)*rect(r.x-.2*r.y,.59,.79,.02+blur)*rect(r.y,-.35,.77,.06+blur)*smoothstep(.0,.32,r.z);
      light+=vec3(1.,.93,1.)*(disk(r,vec3(-.69,.75,.84),.039,.025+blur));
      light+=vec3(.8,.53,.98)*rect(r.x+.24*r.y,-.97,-.88,.022+blur)*rect(h,-.5,.71,.12);
      light+=vec3(.73,.46,.95)*smoothstep(.68,.96,-r.z);
      return light;
    }
    vec3 metal(vec3 p, vec3 n,vec3 e,vec3 r,float fres) {
      float h = r.y+.14*r.x;
      float l=.15+.49*sat(h+.18)+.13*sat(-h+.05);
      l += .27*disk(r,vec3(.72,.45,.04),.23,.21);
      l += .39*rect(h,-.62,-.36,.13);
      l += .23*rect(h,-.8,-.71,.065);
      l += .22*rect(r.x-.17*r.y,-.89,-.7,.075);
      l -= .08*rect(r.x-.29*r.y,.08,.34,.098);
      vec3 col = mix(vec3(.29,.125,.085),vec3(1.,.756,.40),sat(l*1.54));
      col=mix(col,vec3(1.,.96,.73),smoothstep(.53,1.,l));
      col += .23*studio(r,.028)*vec3(1.,.72,.48);
      col += vec3(.071,.049,.021)*sat(n.y);
      col -= vec3(.02,.046,.029)*smoothstep(.30,.85,r.y);
      col *= .83 + .17*smoothstep(-1.,.38,n.y);
      col += vec3(.55,.65,.8)*disk(r,vec3(-.77,.71,.46),.033,.024);
      col += vec3(.62,.58,.51)*disk(r,vec3(.55,.61,-.67),.068,.02);
      col += vec3(.51,.39,.43)*smoothstep(.88,.998,-r.z);
      col = mix(col,vec3(.89,.70,1.),.64*rect(h,-.48,-.20,.13)*smoothstep(.33,.71,-r.x));
      col=mix(col,vec3(.32,.15,.43)+vec3(.46,.26,.22)*sat(.6+n.x),.72*smoothstep(.87,1.,-n.y));
      col+=vec3(.3,.21,.49)*rect(n.y,-.961,-.932,.019);
      col *= 1.-.35*smoothstep(.78,.996,-n.y);
      col=mix(col,vec3(1.15,.89,.55),.19*smoothstep(.31,.86,n.y));
      return mix(col,vec3(1.,.91,.77),fres*.88);
    }
    vec3 gem(vec3 p,vec3 n,vec3 e,vec3 r,float fres) {
      // Exit position of the refracted ray inside the crystal.
      vec3 d=refract(-e,n,.655);
      vec3 t=(sign(d)*.86-p)/(d+vec3(.00001));
      float span=min(t.x,min(t.y,t.z));
      vec3 hit=p+d*span;
      vec3 b=abs(hit);
      float bound=max(min(b.x,b.z),min(max(b.x,b.z),b.y));
      float edge=max(min(abs(p.x),abs(p.z)),min(max(abs(p.x),abs(p.z)),abs(p.y)));
      vec3 base=vec3(.24,.058,.56);
      vec3 color=base+.33*sat(n.y)*vec3(1.,1.,.84);
      color+=vec3(.16,.12,.34)*sat(.34+p.y*.78+.34*p.x);
      color+=vec3(.29,.12,.37)*sat(.85-p.y*.92+p.x*.3)*sat(.58+p.x*.5);
      color+=vec3(.23,.17,.37)*smoothstep(.43,.9,-p.y);
      color+=vec3(.18,.095,.26)*smoothstep(.55,.77,bound);
      color+=vec3(.36,.27,.24)*rect(bound,.756,.787,.023);
      color+=vec3(.31,.21,.33)*rect(edge,.715,.755,.035);
      color+=vec3(.45,.35,.61)*rect(edge,.742,.752,.009);
      color+=vec3(.28,.16,.31)*smoothstep(.63,.86,edge);
      color*=.86+.15*sat(n.y)+.055*sat(-p.x);
      float diag=p.y+p.x*.48;
      color+=vec3(.047,.035,.062)*rect(diag,.44,.78,.14);
      vec3 key=studio(r,.005);
      float bevel=1.-smoothstep(.83,.999,max(abs(n.x),max(abs(n.y),abs(n.z))));
      color=mix(color,vec3(.29,.13,.60)*.75+key*vec3(.66,.52,.76),.9*bevel);
      color+=key*vec3(.24,.20,.34)*(.48+bevel);
      color+=vec3(.43,.32,.36)*smoothstep(.72,.98,r.y)*bevel;
      color+=vec3(.54,.34,.44)*fres;
      color*=1.-.25*smoothstep(.84,1.,n.y);
      color-=vec3(.12,.025,.035)*smoothstep(.8,.98,n.y);
      color+=vec3(.12,.08,.21)*rect(p.x+.6*p.y,-.56,-.315,.23)*sat(.7-n.y);
      return color;
    }
    vec3 ruler(vec3 p,vec3 n,vec3 r,float fres) {
      float x=p.x,y=p.y,z=p.z;
      float gleam=.42+.29*cos(x*.83)+.24*cos(x*1.42+.1);
      vec3 surf=vec3(.108,.075,.20)+.43*vec3(.47,.36,.69)*gleam;
      vec3 gold=mix(vec3(.54,.30,.17),vec3(1.,.89,.59),.4+.59*cos(.86*x+.8));
      if(n.y>.6){
        surf=vec3(.27,.17,.43)+vec3(.28,.24,.34)*gleam;
        float crystal = rect(x,-4.51,-.82,.22);
        float ball = sat(1.-length(vec2((x-2.63)*.7,z*.61)));
        surf=mix(surf,vec3(.16,.035,.43),.92*crystal);
        surf+=vec3(.34,.22,.48)*rect(z,.83,1.07,.16)*crystal;
        surf+=vec3(.67,.42,.13)*smoothstep(.0,.74,ball);
        surf*=1.-.83*smoothstep(.693,.96,ball);
      }else if(n.z>.62){
        float tick=abs(fract(x/.215+.5)-.5)*.215;
        float large=1.-step(.1,abs(fract(x/1.075+.5)-.5));
        float marks=(1.-smoothstep(.005,.016,tick))*rect(y,.024-.116*large,.155,.009);
        surf=mix(surf,vec3(1.,.87,.62),marks*.96);
        surf+=vec3(.25,.14,.32)*rect(y,-.205,-.17,.017);
        surf=mix(surf,gold,rect(y,-.143,-.126,.007));
      }
      surf+=studio(r,.04)*.083;
      float trim=max(smoothstep(.164,.19,abs(y)),smoothstep(4.68,4.75,abs(x)));
      if(n.y>.38) trim*=smoothstep(.98,1.047,abs(z));
      return mix(surf,gold+studio(r,.01)*vec3(.41,.32,.22),trim);
    }
    vec3 pivot(vec3 p,vec3 n,vec3 r,float fres) {
      float y=p.y,x=p.x;
      float dist=min(2.12+y,-.675*y-abs(x));
      float left=1.-smoothstep(-.018,.018,x-.032*y);
      vec3 col=mix(vec3(.17,.09,.29),vec3(.41,.24,.64),left);
      col*=.61+.39*smoothstep(.1,1.5,-y);
      col+=vec3(.39,.28,.59)*sat(.72+.58*x+.61*y)*.51;
      col+=vec3(.42,.33,.62)*(1.-smoothstep(-2.18,-1.99,y));
      col+=vec3(.36,.22,.62)*smoothstep(.68,1.42,abs(x));
      col+=vec3(.51,.26,.77)*rect(dist,.115,.133,.024);
      col+=studio(r,.16)*.19;
      float edge=1.-smoothstep(.063,.087,dist);
      float mark=rect(abs(y+1.43),.052,.136,.011)*rect(x,-.32,.32,.015);
      float light=.5+.49*cos(3.*y+2.*x);
      vec3 gold=mix(vec3(.37,.153,.098),vec3(1.,.79,.49),light);
      gold+=vec3(.64,.57,.47)*rect(dist,.046,.066,.024);
      if(n.z<.85){
        float z=p.z/1.1, t=clamp(-y/2.12,.0,1.);
        float w=t-.16*z+.12*r.x;
        float facet=smoothstep(.492,.508,t+.29*z);
        vec3 body=mix(vec3(.10,.037,.22),vec3(.4,.23,.70),sat(.31+.62*z-.47*t));
        body+=vec3(.22,.18,.38)*rect(w,.11,.56,.26);
        body+=vec3(.25,.17,.49)*rect(w,.21,.275,.049);
        body+=vec3(.09,.049,.13)*facet;
        body+=vec3(.49,.36,.65)*rect(z,-.99,-.94,.02);
        body+=vec3(.27,.22,.45)*smoothstep(.83,.99,z);
        body+=vec3(.18,.08,.22)*rect(t,.904,.989,.032);
        col=body+studio(r,.025)*vec3(.14,.08,.22);
        col=mix(col,gold+vec3(.33,.18,.07),max(smoothstep(.962,.99,abs(z)),smoothstep(.953,.988,t)));
        col*=.66+.34*smoothstep(.01,.17,t);
      }
      else col=mix(col,gold,edge);
      return mix(col,vec3(1.,.889,.70),mark*step(.9,n.z));
    }
    void main(){
      vec3 e=normalize(eye),n=normalize(nor);
      vec3 r=reflect(-e,n);
      float f=sq(sq(1.-sat(dot(n,e))));
      vec3 c;
      if(mat<.5)c=ruler(pos,n,r,f);
      else if(mat<1.5)c=gem(pos,n,e,r,f);
      else if(mat<2.5)c=metal(pos,n,e,r,f);
      else c=pivot(pos,n,r,f);
      // Roll the bright studio reflections gently into white.
      vec3 hi=max(c-.774,0.);
      c=min(c,vec3(.774))+hi/(1.+hi*3.35);
      gl_FragColor=vec4(c,1.);
    }
  `;

  function mesh() {
    const v=[],indices=[];
    let origin=[0,0,0],tr;
    const vert=(p,n)=>v.push(...p,...n,...origin,...tr);
    function grid(n,m,at) {
      const start=v.length/12;
      for(let i=0;i<=n;i++) for(let j=0;j<=m;j++){
        at(i,j);
        if(i<n && j<m){
          const a=start+i*(m+1)+j,b=a+m+1;
          indices.push(a,b,b+1,a,b+1,a+1);
        }
      }
    }
    function box(center,size,r,angle,id) {
      origin=center; tr=[angle,1,id];
      const ranges=size.map(s=>[-s,-s+r*.38,-s+r,...[s-r,s-r*.38,s]]);
      for(let a=0;a<3;a++)for(const sign of [1,-1]){
        const b=(a+1)%3,c=(a+2)%3;
        grid(5,5,(i,j)=>{
          const p=[];
          p[a]=size[a]*sign;p[b]=ranges[b][i];p[c]=ranges[c][j];
          const d=p.map((x,k)=>Math.sign(x)*Math.max(0,Math.abs(x)-size[k]+r));
          const l=Math.hypot(...d);
          const normal=d.map(x=>x/l);
          vert(p.map((x,k)=>x-d[k]+r*normal[k]),normal);
        });
      }
    }
    box([0,.218,0],[4.8,.218,1.06],.049,0,0);
    box([-3.602,1.296,0],[.86,.86,.86],.122,.045,1);
    box([-1.705,1.296,0],[.86,.86,.86],.122,-.058,1);
    origin=[2.6535,1.756,0];tr=[0,1,2];
    grid(52,80,(i,j)=>{
      const a=Math.PI*i/52,b=Math.PI*j/40;
      const n=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];
      vert(n.map(x=>x*1.32),n);
    });
    origin=[0,0,0];tr=[0,0,3];
    const A=[0,0,1.10],B=[-1.431,-2.12,1.10],C=[1.431,-2.12,1.10];
    const [D,E,F]=[A,B,C].map(([x,y])=>[x,y,-1.10]);
    const tri=(a,b,c,n)=>{
      const s=v.length/12;
      vert(a,n);vert(b,n);vert(c,n);indices.push(s,s+1,s+2);
    };
    tri(A,B,C,[0,0,1]);tri(D,F,E,[0,0,-1]);
    for(const [a,b,c,d,n] of [[A,B,E,D,[-1,.675,0]],[A,D,F,C,[1,.675,0]],[B,C,F,E,[0,-1,0]]]){
      tri(a,b,c,n);tri(a,c,d,n);
    }
    return [new Float32Array(v),new Uint16Array(indices)];
  }

  window.NPKinetic=function(host) {
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
    if(!gl)return false;
    const lose=gl.getExtension('WEBGL_lose_context');
    const program=gl.createProgram();
    const uniform=name=>gl.getUniformLocation(program,name);
    let count;
    try{
      for(const [typ,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){
        const shader=gl.createShader(typ);
        gl.shaderSource(shader,src);
        gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const [v,idx]=mesh(); count=idx.length;
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
      ['p','n','center','tr'].forEach((name,i)=>{
        const k=gl.getAttribLocation(program,name);
        gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,gl.FLOAT,false,48,i*12);
      });
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(0,0,0,0);
    }catch(err){
      console.warn('3D balance unavailable',err);
      lose?.loseContext();return false;
    }
    const loc={};for(const id of ['pose','width','aspect','tilt','lift'])loc[id]=uniform(id);
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    canvas.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab;user-select:none';
    canvas.setAttribute('aria-hidden','true');
    let disposed=false,paused=media.matches,frame=0,now=0,tilt=0,spin=0,time=media.matches?2:0;
    let dx=0,dy=0,x=0,y=0,grab=null,active=false,dirty=true;
    const wake=()=>{if(!disposed && !document.hidden && !frame)frame=requestAnimationFrame(tick);};
    function resize(){
      const w=host.clientWidth,h=host.clientHeight;
      if(!w||!h)return false;
      const ratio=Math.min(2,Math.max(1.33,devicePixelRatio),Math.sqrt(1024000/(w*h)));
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      gl.viewport(0,0,canvas.width,canvas.height);
      dirty=true;wake();return true;
    }
    function tick(stamp){
      frame=0;
      if(disposed)return;
      if(!host.isConnected){dispose();return;}
      if(gl.isContextLost()){fallback();return;}
      if(document.hidden)return;
      // The parent controls OS changes and explicit play/pause together.
      const quiet=paused;
      const moving=grab!==null||time<1.82||Math.abs(x-dx)+Math.abs(y-dy)+Math.abs(tilt)+Math.abs(spin)>.006;
      if(!dirty && !moving && stamp-now<40){wake();return;}
      const dt=Math.min(.05,Math.max(0,(stamp-now)/1000));
      now=stamp;
      if(!quiet)time+=dt;
      else time=Math.max(time,2);
      const damp=1-Math.exp(-dt*8);
      x+=(dx-x)*damp; y+=(dy-y)*damp;
      const target=grab===null ? 0 : grab.angle;
      spin+=((target-tilt)*215-spin*16)*dt;tilt+=spin*dt;
      if(quiet){x=dx;y=dy;tilt=target;spin=0;}
      const yaw=.197+.15*x+(quiet?0:.034*Math.sin(time*.71));
      const pitch=.185-.092*y+(quiet?0:.011*Math.cos(time*.9));
      const ratio=canvas.width/canvas.height;
      const motion=quiet?0:-.165*Math.exp(-3.7*time)*Math.cos(time*8)+.017*Math.sin(time*1.27);
      const bob=quiet?0:.062*Math.sin(time*1.7)+.67*Math.exp(-4.6*time)*Math.cos(time*5.2);
      gl.uniform4f(loc.pose,yaw,pitch,26,.45);
      gl.uniform1f(loc.width,Math.max(10.91,ratio*6.38));
      gl.uniform1f(loc.aspect,ratio);
      const cap=Math.min(.255,Math.max(.113,(5.375/ratio-2.78)/3.4));
      gl.uniform1f(loc.tilt,Math.max(-.255,Math.min(cap,tilt+motion)));
      gl.uniform1f(loc.lift,bob);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
      if(dirty && !host.classList.contains('is-ready')){
        if(gl.getError()!==gl.NO_ERROR){fallback();return;}
        host.append(canvas);
        host.classList.add('is-ready');
      }
      dirty=false;
      if(!quiet || grab)wake();
    }
    function move(event){
      const box=canvas.getBoundingClientRect();
      dx=(event.clientX-box.left)/box.width*2-1;dy=(event.clientY-box.top)/box.height*2-1;
      dx=Math.max(-1,Math.min(1,dx));dy=Math.max(-1,Math.min(1,dy));
      if(grab && grab.id===event.pointerId){
        grab.angle=Math.max(-.235,Math.min(.235,.52*(dx-grab.x)-.5*(dy-grab.y)*grab.side));
        grab.delta=Math.max(grab.delta,Math.abs(grab.angle));
      }
      dirty=true;wake();
    }
    function end(event){
      if(!grab || event.pointerId!==grab.id)return;
      if(grab.delta<.028)spin=-3.3*grab.side;
      canvas.style.cursor='grab';grab=null;
      dx=0;dy=0;dirty=true;wake();
    }
    canvas.addEventListener('pointerdown',event=>{
      if(grab||event.button!==0 || !event.isPrimary)return;
      move(event);canvas.setPointerCapture(event.pointerId);canvas.style.cursor='grabbing';
      grab={x:dx,y:dy,side:dx>=0?1:-1,angle:0,delta:0,id:event.pointerId};
    });
    canvas.addEventListener('pointermove',move);
    canvas.addEventListener('lostpointercapture',end);
    canvas.addEventListener('pointerleave',()=>{if(!grab){dx=dy=0;dirty=true;wake();}});
    function fallback(){
      if(disposed)return;
      dispose();
      host.dispatchEvent(new Event('np-no-render'));
    }
    canvas.addEventListener('webglcontextlost',fallback);
    const watch=new ResizeObserver(resize);
    function dispose(){
      if(disposed)return;
      disposed=true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      document.removeEventListener('visibilitychange',wake);
      document.removeEventListener('np-cm-slide-rendered',check);
      host.classList.remove('is-ready');
      canvas.remove();lose?.loseContext();
    }
    function check(){if(!host.isConnected)dispose();}
    document.addEventListener('np-cm-slide-rendered',check);
    document.addEventListener('visibilitychange',wake);
    watch.observe(host);resize();
    return {dispose,pause(flag){paused=Boolean(flag);dirty=true;wake();}};
  };
})();
