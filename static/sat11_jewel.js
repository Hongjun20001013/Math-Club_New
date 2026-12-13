/* A continuous tube swept around the (2,3) torus knot. The two inset
 * gold bands and the engraved lines follow its local frame, not the screen.
 * Use one reusable GPU mesh on the chapter review and on the closing seal.
 */
(() => {
  'use strict';
  const vertex=`
    attribute vec2 uv;
    uniform vec3 pose;
    uniform float focus;
    varying vec3 eye,norm;
    varying vec2 coord;
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    vec3 curve(float u){
      float v=3.*u+focus;
      float r=1.92+.91*cos(v);
      return vec3(r*cos(2.*u),r*sin(2.*u),1.13*sin(v));
    }
    void main(){
      float u=uv.x,v=uv.y;
      vec3 a=curve(u);
      vec3 t=normalize(curve(u+.002)-curve(u-.002));
      vec3 b=normalize(cross(t,vec3(0.,0.,1.)));
      vec3 n=cos(v)*b+sin(v)*cross(t,b);
      vec3 p=a+.516*n;
      p.xy=rot(pose.z)*p.xy;n.xy=rot(pose.z)*n.xy;
      p.yz=rot(pose.x)*p.yz;n.yz=rot(pose.x)*n.yz;
      p.xz=rot(pose.y)*p.xz;n.xz=rot(pose.y)*n.xz;
      vec3 e=vec3(0.,0.,18.)-p;
      norm=n;eye=e;coord=uv;
      gl_Position=vec4(p.xy*4.74,-p.z*1.5,e.z);
    }`;
  const fragment=`
    precision highp float;
    varying vec3 eye,norm; varying vec2 coord;
    uniform float tim,earned;
    float shine(float f,float edge,float power){return pow(max(0.,1.-abs(f-edge)),power);}
    float soft(float a,float b,float v){return smoothstep(a-.02,a+.02,v)*(1.-smoothstep(b-.02,b+.02,v));}
    void main(){
      vec3 n=normalize(norm),e=normalize(eye),r=reflect(-e,n);
      float u=coord.x, v=coord.y+2.0*u;
      float d=dot(n,e);
      float fr=pow(1.-abs(d),2.);
      float sky=dot(r,vec3(-.31,.86,.40));
      float rim=shine(sky,.73,102.)+.25*shine(sky,-.54,32.);
      float env=.59*soft(.49,.70,sky)+.36*soft(-.55,-.36,sky)+.17*soft(.12,.24,r.x);
      float lit=pow(max(0.,dot(r,normalize(vec3(-.39,.61,.62)))),12.)+
        .77*pow(max(0.,dot(r,normalize(vec3(.7,-.5,.4)))),20.);
      float glow=pow(.5+.5*cos(v*2.+.65*sin(4.*u)),3.);
      float flow=pow(.5+.5*cos(3.*u-tim*1.7),18.);
      vec3 amethyst=mix(vec3(.116,.032,.32),vec3(.52,.155,.95),glow*.89+.1);
      amethyst+=vec3(.32,.21,.64)*(sky+.44)*.56+vec3(.31,.22,.49)*fr;
      amethyst+=vec3(.18,.17,.48)*flow+vec3(.14,.1,.45)*pow(.5+.5*sin(v*35.),8.);
      amethyst+=vec3(.24,.19,.5)*smoothstep(.2,.85,abs(r.z));
      amethyst+=vec3(.56,.55,.75)*(env+rim)+vec3(.86,.81,1.)*lit;
      float x=abs(sin(v+.24*sin(3.*u)));
      float band=1.-smoothstep(.195,.219,x)+soft(.33,.38,x);
      vec3 gold=mix(vec3(.53,.225,.082),vec3(1.,.783,.41),smoothstep(-.57,.53,sky));
      gold+=vec3(1.,.83,.53)*(.78*lit+.55*rim+.6*env+.37*fr);
      gold+=vec3(.55,.5,.48)*shine(x,.175,60.);
      vec3 rgb=mix(amethyst,gold,max(band,earned*.62));
      rgb+=vec3(.56,.54,.67)*(1.-smoothstep(.0,.18,abs(d)));
      rgb+=vec3(.9,.74,.39)*flow*(1.-smoothstep(.0,.095,x));
      gl_FragColor=vec4(rgb,1.);
    }`;
  window.NPJewel=(host,compact=false)=>{
    const canvas=document.createElement('canvas');
    canvas.className='npj-crystal';canvas.setAttribute('aria-hidden','true');
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
    if(!gl)return null;
    const ext=gl.getExtension('WEBGL_lose_context');
    const pr=gl.createProgram();
    try{
      for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(pr,shader);gl.deleteShader(shader);
      }
      gl.linkProgram(pr);
      if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
    }catch(err){console.warn('Ornament unavailable',err);ext?.loseContext();return null;}
    const a=compact?128:242,b=compact?36:68,vertices=[],faces=[];
    for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){
      vertices.push(2*Math.PI*i/a,2*Math.PI*j/b);
      if(i<a&&j<b){const k=i*(b+1)+j;faces.push(k,k+1,k+b+1,k+1,k+b+1,k+b+2);}
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(faces),gl.STATIC_DRAW);
    const attr=gl.getAttribLocation(pr,'uv');
    gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    gl.enable(gl.DEPTH_TEST);
    const pos=name=>gl.getUniformLocation(pr,name),time=pos('tim'),pose=pos('pose'),focus=pos('focus'),gold=pos('earned');
    host.append(canvas);
    const resize=()=>{
      const size=Math.min(compact?360:768,Math.round(canvas.clientWidth*Math.min(2.4,Math.max(1.4,devicePixelRatio))));
      if(!size||canvas.width===size&&canvas.height===size)return;
      canvas.width=canvas.height=size;gl.viewport(0,0,size,size);
    };
    let theta=0,x=0,y=0,earned=0;
    const draw=(t,dt,angle,dx,dy,sparks,still=false)=>{
      const z=still?1:1-Math.exp(-dt*4.8);
      theta+=z*(angle-theta);x+=z*(dx-x);y+=z*(dy-y);earned+=z*(sparks-earned);
      resize();
      gl.uniform3f(pose,.18+.12*Math.cos(t*.35)+.58*y,.16*Math.sin(t*.54)+x*.64,.33+t*.125+.21*theta);
      gl.uniform1f(time,t);gl.uniform1f(focus,theta*.97);gl.uniform1f(gold,earned);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,0);
    };
    return {draw,dispose(){canvas.remove();ext?.loseContext();}};
  };
})();
