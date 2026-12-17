/* 使用附 MIT 授權的 CNC GCode Tools 去料核心，網格著色和相機由工作區負責。
 * 毫米為單位，工件表面在 z=0，+Z 指向刀柄。視角與轉速示意不改動 NC 數值。 */
window.HelixScene = (() => {
  'use strict';
  const vs = `
    attribute vec3 coord, normal;
    attribute float kind;
    uniform mat4 projection;
    uniform vec3 tip;
    uniform vec2 spin;
    varying vec3 vN,vP;
    varying float mat;
    void main(){
      mat=kind;
      vP=coord;
      vN=normal;
      if(kind>=1.9 && kind<6.5){
        mat2 r=mat2(spin.x,spin.y,-spin.y,spin.x);
        vP.xy=r*vP.xy;
        vP+=tip;
        vN.xy=r*vN.xy;
      }
      gl_Position=projection*vec4(vP,1.0);
    }`;
  const fs = `
    precision highp float;
    varying vec3 vN,vP;
    varying float mat;
    uniform vec3 eye,tip;
    uniform float radius,cutaway;
    uniform vec3 bounds;
    float sat(float a){return clamp(a,0.,1.);}
    float gauss(float x,float w){return exp(-x*x*w);}
    void main(){
      vec3 n=normalize(vN);
      vec3 light=normalize(vec3(-.48,-.55,.85));
      vec3 h=normalize(eye+light);
      vec3 p=vP/radius;
      float lit=max(dot(n,light),0.);
      float rim=pow(1.-sat(dot(n,eye)),3.);
      vec3 refl=reflect(-eye,n);
      if(mat>6.5){
        // 台面只保留接觸陰影，旋轉後仍貼著工件底部。
        vec2 size=bounds.xy;
        size.y*=1.-.5*cutaway;
        vec2 d=max(abs(vP.xy-vec2(.1,.12)*radius-vec2(0.,bounds.y-size.y))-size,vec2(0.));
        float q=length(d)/radius;
        gl_FragColor=vec4(.06,.16,.25,.23*exp(-q*4.)+.1*exp(-q*1.6));
        return;
      }
      vec3 color;
      if(mat<1.5){
        if(cutaway>.5 && vP.y<0.)discard;
        float depth=sat(-vP.z/bounds.z);
        float machined=mat<.5?smoothstep(.0002,.006,depth):0.;
        float grain=sin(370.*(p.y + p.x*.18)+sin(162.*p.x))*0.003;
        float spec=pow(sat(dot(h,n)),14.);
        // 毛胚、高度圖內壁、側壁分開著色；微斜邊在旋轉時保留金屬高光。
        color=vec3(.66,.735,.798)*(.66+.31*lit+.17*n.z)+vec3(.08*spec+grain+.065*rim);
        if(mat>.5){
          color*=.90+.13*n.z-.11*depth;
          color+=vec3(.018*refl.x+.07*gauss((p.z-.28*p.x+.35*p.y)+.6,8.));
        }else{
          color+=vec3(.045*(p.x+.7*p.y)/3.);
          vec3 cut=vec3(.49,.635,.742)*(.85+.23*lit+.15*n.z-.31*depth);
          color=mix(color,cut,machined);
        }
        vec2 delta=(vP.xy-tip.xy)/radius;
        float clearance=max((tip.z-vP.z)/radius,0.);
        float occlusion=gauss(max(length(delta)-.67,0.),3.8)*exp(-2.3*clearance);
        float shade=gauss(max(length(delta-vec2(.44,.51))-.65,0.),1.3)*exp(-.85*clearance);
        color*=1.-(occlusion*.42+shade*.2)*max(n.z,.0);
      }else if(mat<1.9){
        // 剖切面只顯示剩餘材料；用淡斜紋區分切開的平面和實際孔壁。
        float hatch=smoothstep(.73,.97,sin(24.*(p.x-p.z)));
        color=vec3(.596,.685,.754)*(.96+.07*p.z*radius/bounds.z-.105*hatch);
      }else{
        // 以多條環境反光帶呈現金屬曲率，刀片不依畫面大小改變比例。
        float band=dot(refl,normalize(vec3(.86,.26,.22)));
        float a=.32+.18*lit+.20*n.z+.08*refl.z;
        a+=.5*gauss(band+.52,16.)+.46*gauss(band-.64,12.)+.25*gauss(band+.15,260.);
        a+=.65*pow(sat(dot(h,n)),60.)+.24*rim;
        a+=.008*sin(p.z*130.);
        if(a>.75)a=.75+.255*(1.-exp(-3.9*(a-.75)));
        vec3 steel=vec3(.94,.97,1.)*a;
        if(mat<2.5) color=steel;
        else if(mat<3.5) color=steel*vec3(.38,.42,.49);
        else if(mat<4.5) color=vec3(1.,.66,.16)*(.47+.67*a+.22*lit)+vec3(.18*smoothstep(.9,1.35,a));
        else if(mat<5.5) color=steel*.19;
        else color=vec3(1.,.56,.29)*(.29+.81*a+.19*lit);
        color*=.68+.32*smoothstep(-1.5*radius,.35*radius,vP.z);
      }
      gl_FragColor=vec4(color,1.);
    }`;

  // 通用三角形緩衝格式為 xyz、法線、材質代號。外圍加一道窄倒角，避免銳邊閃爍。
  function border(b,bevel,shadow=false){
    const {xmax:x,ymax:y,zmin:z}=b, a=[];
    const square=(w,h,l)=>[[-w,-h,l],[w,-h,l],[w,h,l],[-w,h,l]];
    const face=(p,q,r,s,n)=>{for(const v of [p,q,r,p,r,s])a.push(...v,...n,shadow?7:1);};
    if(shadow){
      face(...square(x*1.6,y*1.8,z-.02),[0,0,1]);
    }else{
      const top=square(x,y,0), ring=square(x+bevel,y+bevel,-bevel),base=square(x+bevel,y+bevel,z);
      [[0,-1],[1,0],[0,1],[-1,0]].forEach(([u,v],i)=>{
        const j=(i+1)%4;
        face(top[i],top[j],ring[j],ring[i],[u,v,1]);
        face(ring[i],ring[j],base[j],base[i],[u,v,0]);
      });
    }
    return new Float32Array(a);
  }

  function makeGrid(sim){
    const {vx,vy,nx,ny,dx,dy,stock}=sim;
    const vertices=new Float32Array(vx*vy*7);
    const indices=new Uint16Array(nx*ny*6);
    let k=0;
    for(let j=0;j<vy;j++)for(let i=0;i<vx;i++){
      const n=j*vx+i;
      vertices[n*7]=stock.xmin+i*dx;
      vertices[n*7+1]=stock.ymin+j*dy;
      if(i<nx&&j<ny){
        indices[k++]=n; indices[k++]=n+1; indices[k++]=n+vx;
        indices[k++]=n+vx; indices[k++]=n+1; indices[k++]=n+vx+1;
      }
    }
    return {vertices,indices};
  }

  // 只更新正在切削的高度和鄰近法線，回拉時由去料核心復原最接近的快照。
  function updateGrid(sim,vertices,gl){
    const {vx,nx,ny,heights:h,dx,dy}=sim;
    const lo=Math.max(0,sim.dirtyMin-1), hi=Math.min(ny,sim.dirtyMax+1);
    const left=Math.max(0,sim.dirtyMinI-1), right=Math.min(nx,sim.dirtyMaxI+1);
    if(hi<lo)return;
    for(let j=lo;j<=hi;j++){
      for(let i=left;i<=right;i++){
        const n=j*vx+i, k=n*7;
        vertices[k+2]=h[n];
        const x=i&&i<nx?(h[n-1]-h[n+1])/(2*dx):0;
        const y=j&&j<ny?(h[n-vx]-h[n+vx])/(2*dy):0;
        const len=Math.sqrt(1+x*x+y*y);
        vertices[k+3]=x/len;vertices[k+4]=y/len;vertices[k+5]=1/len;
      }
    }
    gl.bufferSubData(gl.ARRAY_BUFFER,lo*vx*28,vertices.subarray(lo*vx*7,(hi+1)*vx*7));
    sim.clearDirty();
  }

  function create(el,overlay,onFailure){
    const gl=el.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
    if(!gl||typeof StockSimulator==='undefined')return null;
    const ctx=overlay.getContext('2d');
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const loc={};
    for(const key of ['projection','spin','tip','eye','radius','bounds','cutaway'])loc[key]=gl.getUniformLocation(program,key);
    const attrs=['coord','normal','kind'].map(key=>gl.getAttribLocation(program,key));
    attrs.forEach(i=>gl.enableVertexAttribArray(i));
    const buffers={};
    for(const key of ['grid','indices','frame','tool','shadow','section'])buffers[key]=gl.createBuffer();
    const counts={};
    function upload(key,a){
      const target=key==='indices'?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;
      gl.bindBuffer(target,buffers[key]);
      gl.bufferData(target,a,key==='grid'||key==='section'?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
      counts[key]=key==='indices'?a.length:a.length/7;
    }
    function draw(key){
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers[key]);
      attrs.forEach((a,i)=>gl.vertexAttribPointer(a,i===2?1:3,gl.FLOAT,false,28,12*i));
      if(key==='grid'){
        updateGrid(sim,grid.vertices,gl);
        gl.drawElements(gl.TRIANGLES,counts.indices,gl.UNSIGNED_SHORT,0);
      }else gl.drawArrays(key==='section'?gl.TRIANGLE_STRIP:gl.TRIANGLES,0,counts[key]);
    }
    // 沿 Y=0 取樣即時高度。奇數列時在相鄰兩列內插，拖曳進度時沿用同一緩衝。
    function drawSection(){
      const {vx,ny,dx,heights}=sim;
      const a=Math.floor(ny/2)*vx,b=Math.ceil(ny/2)*vx;
      for(let i=0;i<vx;i++){
        const x=stock.xmin+i*dx,z=(heights[a+i]+heights[b+i])*.5;
        const k=i*14;
        section[k]=section[k+7]=x;
        section[k+2]=z;section[k+9]=stock.zmin;
        section[k+4]=section[k+11]=-1;
        section[k+6]=section[k+13]=1.7;
      }
      upload('section',section);
      draw('section');
    }
    let yaw=.49, tilt=.52, visible=false, zoom=1, trace=true, pending=0, lastPart='', cad=null;
    let sim, grid, motion, g, pos, fraction, width, height, ratio, stock, detail, section, shape;
    function selectModel(){
      const useCad=document.getElementById('model').value==='cad'&&cad;
      upload('tool',useCad?cad:detail);
      el.dataset.model=useCad?lastPart:'approx';
      request();
    }
    function request(){
      if(!pending&&visible)pending=requestAnimationFrame(()=>{pending=0;paint();});
    }
    const observer=new ResizeObserver(request);
    observer.observe(el);
    el.addEventListener('webglcontextlost',()=>{visible=false;onFailure();});

    function bind(geometry,timeline,prior,part){
      if(motion===timeline)return;
      g=geometry; motion=timeline;
      const d=g.diameter, deepest=Math.max(g.depth,prior?.depth||0);
      stock={xmin:-d*1.13,xmax:d*1.13,ymin:-d*.85,ymax:d*.85,zmin:-deepest-.22*d,zmax:0};
      const tool={shape:'flat',diameter:g.dc,flutes:2};
      const cells=g.turns>48?17000:el.clientWidth>650?48000:31000;
      sim=new StockSimulator(stock,new Map([[motion.toolNumber,tool]]),{maxCells:cells});
      // 第二段沿用前段的孔，擴孔模式則以貫穿預孔作為示意。
      if(prior&&prior.diameter>0&&prior.diameter<d){
        sim.base=new Float32Array(sim.heights.length);
        for(let j=0;j<sim.vy;j++)for(let i=0;i<sim.vx;i++){
          const x=stock.xmin+i*sim.dx,y=stock.ymin+j*sim.dy;
          if(x*x+y*y<=prior.diameter**2/4)sim.base[j*sim.vx+i]=prior.depth?-prior.depth:stock.zmin;
        }
      }
      sim.setSegments(motion.segments);
      sim.snapshotInterval=Math.max(16,Math.ceil(motion.segments.length/10));
      grid=makeGrid(sim);
      section=new Float32Array(sim.vx*14);
      upload('grid',grid.vertices);upload('indices',grid.indices);
      upload('frame',border(stock,d*.012));upload('shadow',border(stock,0,true));
      const key=[part,g.dc,g.depth].join('/');
      if(key!==shape){
        shape=key;detail=window.buildHelixCutter({...g,part});
      }
      if(part!==lastPart){
        lastPart=part;cad=null;
        const choice=document.getElementById('model');
        choice.options[1].disabled=true;
        // 注意：換刀時清掉前一支幾何，過期的下載不得覆蓋新料號。
        if(window.loadHelixCAD)window.loadHelixCAD(part).then(data=>{
          if(lastPart!==part)return;
          if(!data?.length){choice.value='detail';return;}
          cad=data;
          choice.options[1].disabled=false;
          selectModel();
        }).catch(()=>{if(lastPart===part)choice.value='detail';});
      }
      selectModel();
    }
    function paint(){
      if(!visible||!sim||!pos||!el.clientWidth||!el.clientHeight)return;
      width=el.clientWidth;height=el.clientHeight;
      ratio=Math.min(window.devicePixelRatio||1.4,1.8,1600/width);
      if(el.width!==Math.round(width*ratio)||el.height!==Math.round(height*ratio)){
        el.width=overlay.width=Math.round(width*ratio);
        el.height=overlay.height=Math.round(height*ratio);
        gl.viewport(0,0,el.width,el.height);
      }
      const {x,y,z,index,u}=pos;
      const done=sim.advanceTo(u>=1?index+1:index,4,u>=1?0:u);
      if(!done)request();
      const d=g.diameter, depth=-stock.zmin;
      const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(tilt),b=Math.sin(tilt);
      const right=[c,s,0], up=[-s*b,c*b,a], eye=[s*a,-c*a,b];
      const scale=Math.min(width/(d*3.26),height/(d*2.35+depth*.87))*zoom;
      const origin=height*.51+(d*.22-depth*.4)*scale;
      const sx=2*scale/width, sy=2*scale/height, sz=-1/(depth+g.dc*14+d*4);
      const matrix=new Float32Array(16);
      for(let i=0;i<3;i++){
        matrix[i*4]=right[i]*sx;matrix[i*4+1]=up[i]*sy;matrix[i*4+2]=eye[i]*sz;
      }
      matrix[13]=1-2*origin/height;matrix[15]=1;
      gl.uniformMatrix4fv(loc.projection,false,matrix);
      gl.uniform3fv(loc.eye,eye);
      gl.uniform3f(loc.tip,x,y,z);
      gl.uniform3f(loc.bounds,stock.xmax,stock.ymax,depth);
      const cutaway=document.getElementById('slice').getAttribute('aria-pressed')==='true';
      gl.uniform1f(loc.cutaway,cutaway?1:0);
      gl.uniform1f(loc.radius,g.dc*.5);
      // 低速自轉幫助辨認刀片位置，與進給無關。
      const spin=-fraction*(Math.min(18,g.turns)+2)*3.4;
      gl.uniform2f(loc.spin,Math.cos(spin),Math.sin(spin));
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      draw('shadow');
      gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
      draw('frame');draw('grid');
      if(cutaway)drawSection();
      draw('tool');
      const project=({x,y,z})=>[width/2+scale*(x*c+y*s),origin-scale*(up[0]*x+up[1]*y+z*a)];
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
      if(trace)drawPath(project,scale);
      // 軸向縮圖固定於畫布角落，與工件一起轉動。
      if(width>435){
        ctx.font='600 11px Segoe UI, sans-serif';
        ctx.textAlign='center';ctx.textBaseline='middle';
        const ox=46,oy=height-49;
        ['X','Y','Z'].forEach((axis,i)=>{
          const u=right[i],v=-up[i];
          ctx.fillStyle=ctx.strokeStyle=['#b64d28','#297462','#226daa'][i];
          ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(ox,oy);
          ctx.lineTo(ox+u*25,oy+v*25);ctx.stroke();
          ctx.fillText(axis,ox+u*36,oy+v*36);
        });
      }
    }
    function drawPath(project,scale){
      const {segments}=motion;
      const path=(start,end,inc,color,weight,dash)=>{
        if(start>=end)return;
        ctx.beginPath();ctx.moveTo(...project(segments[start].start));
        for(let i=start;i<end;i+=inc)ctx.lineTo(...project(segments[i].end));
        ctx.lineTo(...project(end===pos.index?pos:segments[end-1].end));
        ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
      };
      // 超過 16 圈時只描出刀尖附近的刀路，去料和行號依然使用完整程式。
      const count=g.turns>16?115:segments.length;
      const start=Math.max(0,pos.index-count), end=Math.min(segments.length,pos.index+count);
      const retract=segments.length-1;
      path(pos.index,Math.min(end,retract),1,'rgba(4,84,145,.52)',1.15,[4,4]);
      path(start,Math.min(pos.index,retract),1,'rgba(0,96,159,.72)',1.45,[]);
      if(pos.phase==='retract')path(retract,segments.length,1,'#247bb4',1.5,[4,4]);
      const [x,y]=project(pos);
      ctx.beginPath();ctx.arc(x,y,4.5,0,Math.PI*2);ctx.fillStyle='#f05a1a';ctx.fill();
      ctx.strokeStyle='white';ctx.lineWidth=1.8;ctx.stroke();
    }
    let grab=null;
    function rotate(dx,dy){
      yaw-=dx*.008;tilt=Math.min(1.53,Math.max(.12,tilt+dy*.007));request();
    }
    el.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      el.setPointerCapture(e.pointerId);grab=[e.clientX,e.clientY];
    };
    el.onlostpointercapture=()=>{grab=null;};
    el.onpointermove=e=>{
      if(!grab||!el.hasPointerCapture(e.pointerId))return;
      rotate(e.clientX-grab[0],e.clientY-grab[1]);grab=[e.clientX,e.clientY];
    };
    el.onkeydown=e=>{
      const turn={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,15],ArrowDown:[0,-15]}[e.key];
      if(turn){e.preventDefault();rotate(...turn);}
      if(e.key==='Home')reset();
    };
    function reset(){yaw=.49;tilt=.52;request();}
    el.ondblclick=reset;
    return {
      bind,reset,selectModel,
      hide(){visible=false;},
      render(point,t,mag,showPath){
        visible=true;pos=point;fraction=t;zoom=mag;trace=showPath;paint();
      }
    };
  }
  return {create};
})();
