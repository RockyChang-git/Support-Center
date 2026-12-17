/* 雙刃刀具的示意外觀，與原廠 CAD 包絡分開顯示。以刀具半徑為單位建模，刀尖在 Z=0。
   只供顯示；實際去料剖面由模擬器按刀徑建立，不用這組示意網格量測。 */
window.buildHelixCutter = function buildHelixCutter(options) {
  'use strict';
  const {dc, series, part, depth} = options;
  const radius = dc / 2;
  const head = String(series) === '99323' || String(part).includes('99323-');
  const shank = String(part).includes('025-4265') ? 25 / dc : (dc - (dc >= 22 ? 2 : 1)) / dc;
  const length = Math.max(10, (Number(depth) || 0) / radius + 6.5);
  const steel = 2, gunmetal = 3, shade = 5, coating = head ? 6 : 4;
  const tau = 2 * Math.PI;
  const { sin, cos } = Math;
  const data = [];
  const array = (n, fn) => Array.from({ length:n }, (_, i) => fn(i, tau*i/n));
  const polar = (r, a, z) => [r*cos(a), r*sin(a), z];
  const diff = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
  function normal([a,b,c], [x,y,z]) {
    const nx=b*z-c*y, ny=c*x-a*z, nz=a*y-b*x;
    const mag = Math.hypot(nx, ny, nz);
    return mag > 1e-9 ? [nx/mag, ny/mag, nz/mag] : null;
  }
  function vertex(p, n, mat) {
    data.push(p[0]*radius, p[1]*radius, p[2]*radius, n[0], n[1], n[2], mat);
  }
  function triangle(a,b,c,mat,na,nb,nc) {
    const flat = normal(diff(b,a), diff(c,a));
    if (!flat) return;
    vertex(a, na || flat, mat);
    vertex(b, nb || flat, mat);
    vertex(c, nc || flat, mat);
  }

  // 每排由刀尖朝刀柄推進。平滑曲面取相鄰排的切向量，倒角及刀片保留稜線。
  function loft(rows, mat, smooth = false, closed = true) {
    const n = rows[0].length;
    const normals = rows.map((row,k) => {
      if (!smooth) return [];
      const lower=rows[Math.max(0,k-1)], upper=rows[Math.min(rows.length-1,k+1)];
      return row.map((_,i) => {
        const prev=closed ? (i+n-1)%n : Math.max(0,i-1);
        const next=closed ? (i+1)%n : Math.min(n-1,i+1);
        return normal(diff(row[next],row[prev]), diff(upper[i],lower[i]));
      });
    });
    for (let k=1; k<rows.length; k++) {
      const a=rows[k-1], b=rows[k], u=normals[k-1], v=normals[k];
      for (let i=0; i<(closed?n:n-1); i++) {
        const j=(i+1)%n;
        triangle(a[i],a[j],b[j],mat,u[i],u[j],v[j]);
        triangle(a[i],b[j],b[i],mat,u[i],v[j],v[i]);
      }
    }
  }
  const disc = (r,z) => array(96,(_,a) => polar(r,a,z));
  function lathe(profile) {
    for (let i=1; i<profile.length; i++) {
      const [r,z,mat=steel]=profile[i];
      loft([disc(...profile[i-1]),disc(r,z)],mat,true);
    }
  }

  // 左右兩個刀座各挖出約四分之一圓，在刀片上方以曲面銜接排屑槽。
  const start = -2.02, end = -.065;
  const pocket = [
    polar(.94,start,0),[-.37,-.854],[-.317,-.833],[-.268,-.794],[-.222,-.72],
    [-.166,-.60],[-.10,-.43],[-.052,-.31],[-.007,-.216],[.033,-.154],
    [.073,-.111],[.114,-.086],[.170,-.073],[.27,-.065],[.46,-.065],
    [.68,-.065],[.84,-.065],[.925,-.065],
    ...array(30,i => polar(.94,end+(start+Math.PI-end)*i/30,0))
  ];
  function section(z, blend, spin, scale=1) {
    return array(96, (i,a) => {
      const sign=i<48?1:-1;
      const [px,py]=pocket[i%48];
      const x=sign*px*(1-blend)+.94*blend*cos(a+start);
      const y=sign*py*(1-blend)+.94*blend*sin(a+start);
      return [(x*cos(spin)-y*sin(spin))*scale, (y*cos(spin)+x*sin(spin))*scale,z];
    });
  }
  const rim = section(.077,0,0,.94);
  for (let i=0; i<rim.length; i++) triangle([0,0,.077],rim[(i+1)%96],rim[i],gunmetal);
  loft([rim,section(.133,0,0)],steel,true);
  const neckZ=head?2.35:1.92;
  const neckSpin=Math.round((start+(head ? .86 : .6))*96/tau)*tau/96-start;
  const rows = [section(.133,0,0),section(.8,0,0),section(.875,0,0)];
  for (let i=1;i<=14;i++) {
    const t=i/14;
    rows.push(section(.875+(neckZ-.875)*t, t*t*(3-2*t), neckSpin*t*t));
  }
  loft(rows,steel,true);

  if (head) {
    // 內冷式短刀頭，保留接桿肩部和分件接縫。
    lathe([[.94,neckZ],[.94,2.65],[.912,2.69],[.77,2.69,gunmetal],
      [.77,2.728,shade],[.84,2.728],[.865,2.75],[.865,2.84],
      [.841,2.86,gunmetal],[.841,2.89,shade],[.865,2.91],[.865,length],[0,length]]);
  } else {
    // 雙頭螺旋凸緣，兩側分別取法線以保留金屬刃帶的高光。
    const root=.742, outer=.94, top=6.85;
    lathe([[outer,neckZ],[outer,2.07],[root,2.22],[root,top-.19],
      [outer,top-.045],[outer,top],[shank,top+.055],[shank,length],[0,length]]);
    for (const offset of [0,Math.PI]) {
      const helix = (r,dz) => array(113,i => {
        const z=1.98+(top-2.13)*i/112;
        return polar(r,offset+2.35*(z-2)-1.85,z+dz);
      });
      const profile=[[root-.006,-.08],[outer-.026,0],[outer,.019],[outer,.205],[outer-.02,.224],[root-.006,.30]];
      for (let i=1;i<profile.length;i++) {
        loft([helix(...profile[i-1]),helix(...profile[i])],steel,true,false);
      }
    }
  }

  // 刀片在 XZ 平面成形，前方朝 -Y，背面刀座旋轉半圈。刀尖外緣限制在 Dc。
  for (const s of [1,-1]) {
    const place = (x,z,d) => [s*x,-s*d,z];
    const cx=.55, cz=.415;
    const flank=.206, halfWidth=Math.sqrt(1-flank*flank)-cx;
    const edge = [[-.37,-.415],[-.28,-.415],[-.227,-.358],[-.175,-.415],
      [-.075,-.415],[-.024,-.358],[.029,-.415],[.131,-.415],[.182,-.358],
      [.236,-.415],[.37,-.415],[halfWidth,-.36],[halfWidth,.36]];
    const outline = [...edge,...edge.map(([x,z])=>[-x,-z])];
    const plate = (k,d) => outline.map(([x,z]) => place(cx+x*k,cz+z*k,d));
    const seat = plate(.9,.032);
    const face = plate(.876,.225);
    loft([seat,plate(.958,.078),plate(.958,.104)],gunmetal);
    loft([plate(.88,.102),plate(1,flank),plate(.955,.232),plate(.91,.232),face],coating);
    const cap=place(cx,cz,.225);
    for (let i=0;i<face.length;i++) triangle(cap,face[i],face[(i+1)%face.length],coating);
    // 同心沉孔、圓錐螺帽與內六瓣凹穴，近看仍有可辨識的深度。
    const ring = (r,d,lobe=0) => array(48,(_,a)=>{
      const size = r+lobe*cos(a*6);
      return place(cx+size*cos(a),cz+size*sin(a),d);
    });
    const socket = ring(.102,.246,.017);
    loft([ring(.261,.224),ring(.232,.244),ring(.20,.244)],shade,true);
    loft([ring(.201,.234),ring(.207,.254),ring(.174,.277),ring(.11,.277,.017)],steel,true);
    loft([ring(.11,.277,.017),socket],gunmetal,true);
    loft([socket,ring(0,.246)],shade);
  }
  return new Float32Array(data);
};
