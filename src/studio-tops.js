// Original procedural wardrobe. All items use generic garment construction cues;
// no logos, licensed patterns or third-party assets. Units match Studio's rig.
export const studioTops=Object.freeze({
  social:{label:'Camisa social',color:'#d5e4ec'},
  longsleeve:{label:'Camiseta manga longa',color:'#555c6e'},
  tank:{label:'Regata',color:'#b18179'},
  oversize:{label:'Camiseta oversized',color:'#8e8d85'},
  flannel:{label:'Camisa xadrez',color:'#91444c'},
  knit:{label:'Suéter de tricô',color:'#c3a98a'},
  turtleneck:{label:'Gola alta',color:'#667568'},
  cardigan:{label:'Cardigan aberto',color:'#927c9c'},
  bomber:{label:'Jaqueta bomber',color:'#77836a'},
  denim:{label:'Jaqueta jeans',color:'#59768e'},
  varsity:{label:'Jaqueta college',color:'#5a567a'},
  blazer:{label:'Blazer',color:'#3d414a'},
  puffer:{label:'Casaco acolchoado',color:'#948778'},
  trench:{label:'Sobretudo com cinto',color:'#ac8b68'}
});

export function addStudioTops(ctx){
  const {THREE,chest,female,arms,helpers:h,palette:p}=ctx;
  const {M,tint,variant,mesh,ell,loft,seg,tube,box}=h;
  const meta={vesti_category:'top'};
  const thread=M('#777c7e','Studio | linha neutra');
  const pale=M('#e3ddd1','Studio | malha contrastante');
  const dark=M('#30343d','Studio | debrum escuro');
  const metal=p.metal,black=p.black,skin=p.skin;
  const bodyBase=[
    [.973,.173,.116,0,0,.76],
    [1.045,.181,.114,0,0,.8],
    [1.15,.168,.112,0,0,.85],
    [1.27,.194,.127,0,0,1],
    [1.43,.246,.135,0,0,1],
    [1.53,.253,.127,-.005,0,1],
    [1.60,.206,.098,-.008,0,1],
    [1.645,.097,.078,-.009,0,1]
  ];
  function profile(id){
    const extra={social:.010,longsleeve:.003,tank:-.006,oversize:.028,flannel:.013,knit:.014,turtleneck:.001,cardigan:.024,bomber:.028,denim:.023,varsity:.035,blazer:.023,puffer:.048,trench:.040}[id];
    let result=bodyBase.map(([y,x,z,c,cx,p])=>{
      let rx=x+extra,rz=z+extra*.68;
      if(id==='tank'&&y>1.42)rx*=y>1.56?.93:.83;
      if(id==='oversize'&&y>1.42&&y<1.60)rx+=.009;
      if(id==='blazer'&&y>=1.43&&y<=1.53)rx+=.01;
      if(id==='bomber'&&y<1.06){rx-=.018;rz-=.008}
      if(id==='puffer'&&y<1.05){rx-=.014;rz-=.012}
      if(id==='turtleneck'&&y>1.60){rx=.075;rz=.071}
      if(female){rx*=y>1.37?.90:y<1.08?1.16:y<1.30?.96:1;rz*=y<1.08?1.04:y>1.3&&y<1.55?1.055:1}
      return [y,rx,rz,c,cx,p]
    });
    if(id==='trench'){
      const hip=female?1.15:1;
      result.unshift([.765,.211*hip,.145,.002,0,.77],[.84,.204*hip,.142,0,0,.79])
    }else if(id==='oversize'||id==='cardigan'){
      result.unshift([.915,result[0][1]+.015,result[0][2]+.008,0,0,.78])
    }
    // Puffer contour is composed of smooth bulged channels rather than painted rectangles.
    if(id==='puffer'){
      const refined=[];
      for(let i=0;i<result.length-1;i++){
        const a=result[i],b=result[i+1];
        refined.push(a);
        if(b[0]<1.60){
          refined.push(a.map((v,k)=>k===0?(a[0]+b[0])/2:k===1?(a[1]+b[1])/2+.011:k===2?(a[2]+b[2])/2+.012:(a[k]+b[k])/2))
        }
      }
      refined.push(result.at(-1));result=refined
    }
    return result
  }
  function sample(rings,y){
    let a=rings[0],b=rings[1];
    if(y<=a[0])return a;
    if(y>=rings.at(-1)[0])return rings.at(-1);
    for(let i=1;i<rings.length;i++)if(y<=rings[i][0]){a=rings[i-1];b=rings[i];break}
    const t=(y-a[0])/(b[0]-a[0]);return a.map((v,k)=>v+(b[k]-v)*t)
  }
  function surface(rings,x,y,pad=.004,back=false){
    const r=sample(rings,y),pow=r[5]||1;
    const ratio=Math.min(.999,Math.abs(x-(r[4]||0))/r[1]),c=Math.sqrt(Math.max(0,1-ratio**(2/pow)));
    return [x,y,(r[3]||0)+(back?-1:1)*(r[2]*c**pow+pad)]
  }
  const seams=(parent,rings,points,radius,material,pad=.004,back=false)=>tube(parent,points.map(([x,y])=>surface(rings,x,y,pad,back)),radius,material,material.name?.startsWith('TINT_TOP')?meta:undefined);
  function band(parent,rings,y1,y2,material,pad=.005){
    const section=[y1,(y1+y2)/2,y2].map(y=>{const a=sample(rings,y).slice();a[0]=y;a[1]+=pad;a[2]+=pad;return a});
    return loft(parent,section,material,meta)
  }
  function patch(parent,rings,xy,ma,pad=.008,tagged=false){
    // Subdivide polygon fan against the curved shell (not a flat billboard).
    const cx=xy.reduce((n,v)=>n+v[0],0)/xy.length,cy=xy.reduce((n,v)=>n+v[1],0)/xy.length;
    const vertices=[],indices=[],n=4;
    for(let e=0;e<xy.length;e++){
      const a=xy[e],b=xy[(e+1)%xy.length],rows=[];
      for(let j=0;j<=n;j++){
        rows[j]=[];
        for(let k=0;k<=j;k++){
          const u=j===0?0:(j-k)/n,v=k/n;
          rows[j].push(vertices.length/3);
          vertices.push(...surface(rings,cx+(a[0]-cx)*u+(b[0]-cx)*v,cy+(a[1]-cy)*u+(b[1]-cy)*v,pad));
        }
        if(j)for(let k=0;k<j;k++){
          indices.push(rows[j-1][k],rows[j][k],rows[j][k+1]);
          if(k<j-1)indices.push(rows[j-1][k],rows[j][k+1],rows[j-1][k+1]);
        }
      }
    }
    // Guarantee outward-facing front panel normals regardless of point ordering.
    const area=xy.reduce((sum,a,i)=>{const b=xy[(i+1)%xy.length];return sum+a[0]*b[1]-b[0]*a[1]},0);
    if(area<0)for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
    return mesh(parent,geo,ma,0,0,0,tagged?meta:undefined)
  }
  function shell(parent,rings,ma,gap){
    const n=52,positions=[],indices=[];
    for(const [y,rx,rz,z,x,p] of rings){
      const g=Math.min(rx*.87,Math.max(.008,gap(y))),start=Math.asin((g/rx)**(1/(p||1)));
      for(let i=0;i<=n;i++){
        const a=start+(2*Math.PI-2*start)*i/n,s=Math.sin(a),c=Math.cos(a);
        positions.push((x||0)+rx*Math.sign(s)*Math.abs(s)**(p||1),y,(z||0)+rz*Math.sign(c)*Math.abs(c)**(p||1))
      }
    }
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
      const a=j*(n+1)+i,b=a+1,c=b+n+1,d=a+n+1;indices.push(a,b,d,b,c,d)
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
    mesh(parent,geo,ma,0,0,0,meta)
  }
  function roundCollar(g,rings,ma,level=1.624,width=.084){
    seams(g,rings,[[-width,level],[0,level-.025],[width,level]],.007,ma,.007);
    seams(g,rings,[[-width,level],[0,level+.008],[width,level]],.005,ma,.006,true)
  }
  function button(g,rings,x,y,material=metal,r=.006){
    const [px,py,pz]=surface(rings,x,y,.009);ell(g,px,py,pz,r,r,.0037,material)
  }
  function zipper(g,rings,y0,y1,x=0){
    seams(g,rings,[[x,y0],[x,(y0+y1)/2],[x,y1]],.0042,dark,.010);
    seams(g,rings,[[x,y0+.008],[x,(y0+y1)/2],[x,y1-.008]],.0017,metal,.014);
    const [xx,yy,zz]=surface(rings,x,y1-.027,.018);
    box(g,xx,yy,zz,.011,.023,.006,metal);
  }
  function patchPocket(g,rings,s,y,ma,flap=false){
    const x=s*.095,w=.036;
    patch(g,rings,[[x-w,y+.047],[x+w,y+.047],[x+w,y-.016],[x,y-.027],[x-w,y-.016]],ma,.007,true);
    seams(g,rings,[[x-w,y+.046],[x-w,y-.015],[x,y-.025],[x+w,y-.015],[x+w,y+.046]],.0027,thread,.010);
    if(flap){
      patch(g,rings,[[x-w-.005,y+.050],[x+w+.005,y+.050],[x,y+.020]],ma,.013,true);
      button(g,rings,x,y+.032,metal,.005)
    }else seams(g,rings,[[x-w,y+.047],[x+w,y+.047]],.0033,thread,.012)
  }
  function shirtCollar(g,rings,mat){
    for(const s of [-1,1]){
      patch(g,rings,[[s*.018,1.642],[s*.077,1.638],[s*.097,1.596],[s*.046,1.565]],mat,.013,true);
      seams(g,rings,[[s*.018,1.642],[s*.046,1.565],[s*.097,1.596]],.0018,thread,.016)
    }
  }
  function lapels(g,rings,ma,wide=false){
    for(const s of [-1,1]){
      const w=wide?.135:.106;
      patch(g,rings,[[s*.060,1.635],[s*w,1.580],[s*.064,1.532],[s*(w+.017),1.514],[s*.038,1.356],[s*.016,1.396]],ma,.012,true);
      seams(g,rings,[[s*.061,1.633],[s*w,1.58],[s*.064,1.532],[s*(w+.017),1.514],[s*.038,1.356]],.0025,thread,.018)
    }
  }
  function garmentSleeves(id,ma){
    if(id==='tank')return;
    const sleevedShort=id==='oversize',coat=['bomber','denim','varsity','blazer','cardigan','puffer','trench'].includes(id);
    const puff=id==='puffer',bulk=puff?.022:id==='oversize'?.017:coat?.009:id==='knit'?.005:0;
    for(const arm of arms){
      const {side,ax,upper,fore,shoulder,elbow,wrist}=arm;
      const g=variant(upper,'top',id),s=side;
      const sleeveMa=id==='varsity'?pale:ma;
      if(sleevedShort){
        const end=[s*.282*ax,1.327,.004];
        seg(g,shoulder,end,[[0,.08,.077],[.20,.098,.089],[.68,.092,.084],[.98,.082,.075],[1,.081,.074]],ma,meta);
        continue;
      }
      const upperProfile=puff?[[0,.083,.080],[.18,.111,.105],[.38,.091,.088],[.58,.106,.099],[.78,.089,.082],[.94,.097,.091],[1,.078,.071]]:[[0,.071+bulk,.072+bulk],[.18,.092+bulk,.084+bulk],[.52,.087+bulk,.075+bulk],[.9,.068+bulk,.063+bulk],[1,.067+bulk,.061+bulk]];
      seg(g,shoulder,elbow,upperProfile,sleeveMa,id==='varsity'?undefined:meta);
      const lower=variant(fore,'top',id);
      const lowerProfile=puff?[[0,.078,.071],[.16,.088,.083],[.30,.077,.070],[.46,.080,.076],[.62,.065,.062],[.78,.066,.061],[.93,.047,.045],[1,.044,.043]]:[[0,.069+bulk,.063+bulk],[.26,.075+bulk,.066+bulk],[.64,.055+bulk*.65,.050+bulk*.65],[.88,.045+bulk*.4,.043+bulk*.4],[1,.044,.042]];
      seg(lower,elbow,wrist,lowerProfile,sleeveMa,id==='varsity'?undefined:meta);
      const sub=(t)=>elbow.map((e,i)=>e+(wrist[i]-e)*t);
      const rim=['bomber','varsity','puffer'].includes(id)?dark:id==='social'||id==='flannel'?ma:ma;
      const cuffR=['bomber','varsity','puffer'].includes(id)?.050:.048;
      seg(lower,sub(.86),wrist,[[0,cuffR,cuffR*.98],[1,.045,.044]],rim,rim===ma?meta:undefined);
      if(['social','flannel','denim','blazer','trench'].includes(id)){
        const a=sub(.91);ell(lower,a[0]+s*.023,a[1],a[2]+.037,.006,.006,.0038,metal);
        if(id==='blazer'||id==='trench'){const b=sub(.82);ell(lower,b[0]+s*.023,b[1],b[2]+.041,.0057,.0057,.0037,metal)}
      }
      if(['bomber','varsity'].includes(id)){
        const a=sub(.91),b=sub(.94);seg(lower,a,b,[[0,.048,.048],[1,.047,.047]],pale)
      }
      if(id==='bomber'&&s<0){
        const a=shoulder.map((e,i)=>e+(elbow[i]-e)*.42),b=shoulder.map((e,i)=>e+(elbow[i]-e)*.66);
        tube(g,[[a[0],a[1],a[2]+.09],[b[0],b[1],b[2]+.078]],.0036,metal)
      }
    }
  }

  for(const [id,entry] of Object.entries(studioTops)){
    const g=variant(chest,'top',id),rings=profile(id),ma=tint('top',entry.color,id);
    const open=['cardigan','blazer','trench','denim'].includes(id);
    const gap=id==='blazer'||id==='trench'?(y=>y>1.37?.026+Math.min(.056,(y-1.37)*.23):.017):(()=>.035);
    if(open){
      const inner=bodyBase.map(([y,x,z,c,cx,p])=>[y,x*(female&&y>1.37?.89:1),z,c,cx,p]);
      loft(g,inner,pale);
      shell(g,rings,ma,gap);
      for(const s of [-1,1])seams(g,rings,rings.map(r=>[s*gap(r[0]),r[0]]),id==='cardigan'?.009:.005,ma,.008)
    }else loft(g,rings,ma,meta);

    garmentSleeves(id,ma);
    const y0=rings[0][0];
    if(id==='social'||id==='flannel'){
      shirtCollar(g,rings,ma);
      patch(g,rings,[[-.016,y0+.005],[.016,y0+.005],[.016,1.601],[-.016,1.601]],ma,.006,true);
      seams(g,rings,[[.016,y0+.015],[.016,1.33],[.016,1.61]],.0019,thread,.010);
      for(let i=0;i<7;i++)button(g,rings,0,y0+.055+i*.079,pale,.006);
      patchPocket(g,rings,-1,1.426,ma,id==='flannel');
      if(id==='flannel'){
        patchPocket(g,rings,1,1.426,ma,true);
        for(let y=1.035;y<1.57;y+=.085){
          const x=sample(rings,y)[1]*.87;
          const line=Array.from({length:9},(_,i)=>[-x+2*x*i/8,y]);
          seams(g,rings,line,.004,dark,.006);
          seams(g,rings,line,.003,thread,.005,true);
        }
        for(let x=-.126;x<=.127;x+=.063){
          const line=Array.from({length:8},(_,i)=>[x,1.00+.07*i]);
          seams(g,rings,line,.0037,dark,.006);seams(g,rings,line,.0037,thread,.005,true)
        }
      }
    }else if(id==='tank'){
      patch(g,rings,[[-.080,1.642],[.080,1.642],[.074,1.575],[0,1.531],[-.074,1.575]],skin,.005);
      seams(g,rings,[[-.08,1.642],[-.074,1.575],[0,1.531],[.074,1.575],[.08,1.642]],.006,pale,.009);
      for(const s of [-1,1])seams(g,rings,[[s*.083,1.634],[s*.164,1.532],[s*.162,1.425]],.006,pale,.006)
    }else if(id==='longsleeve'||id==='oversize'){
      roundCollar(g,rings,ma);
      band(g,rings,y0,y0+.018,ma,.004);
      if(id==='longsleeve')for(const s of [-1,1])seams(g,rings,[[s*.079,1.62],[s*.143,1.53],[s*.204,1.41]],.0021,thread);
      else {patchPocket(g,rings,-1,1.425,ma,false)}
    }else if(id==='knit'||id==='turtleneck'||id==='cardigan'){
      band(g,rings,y0,y0+.044,ma);
      for(let x=-.145;x<.15;x+=.026)if(Math.abs(x)>.039||id!=='cardigan'){
        seams(g,rings,[[x,y0+.004],[x,y0+.040]],.0017,thread,.007)
      }
      if(id==='turtleneck'){
        loft(g,[[1.604,.090,.078,-.009],[1.656,.075,.071,-.008],[1.691,.076,.071,-.008]],ma,meta);
        for(let i=0;i<4;i++){
          loft(g,[[1.62+i*.021,.084-i*.002,.075-i*.001,-.008],[1.623+i*.021,.086-i*.002,.077-i*.001,-.008]],ma,meta)
        }
      }else if(id==='knit'){
        roundCollar(g,rings,ma);
        for(const x of [-.092,0,.092]){
          for(const phase of [0,Math.PI]){const line=Array.from({length:10},(_,i)=>[x+.009*Math.sin(i*1.5+phase),1.07+i*.047]);seams(g,rings,line,.003,ma,.009)}
        }
      }else {
        for(const s of [-1,1]){
          seams(g,rings,[[s*.035,1.60],[s*.055,1.45],[s*.035,1.23],[s*.035,1.00]],.006,ma,.010);
          patchPocket(g,rings,s,1.112,ma);
        }
        for(let i=0;i<5;i++)button(g,rings,.048,1.063+i*.077,metal,.0065)
      }
    }else if(id==='bomber'||id==='varsity'){
      roundCollar(g,rings,dark,1.628,.087);band(g,rings,y0,y0+.047,dark,.007);
      if(id==='varsity'){
        band(g,rings,y0+.014,y0+.022,pale,.011);
        for(let i=0;i<7;i++)button(g,rings,0,1.06+i*.078,metal,.0065);
        // Original geometric V badge, not a commercial insignia.
        seams(g,rings,[[-.13,1.48],[-.107,1.443],[-.085,1.48]],.0055,pale,.009)
      }else zipper(g,rings,y0+.032,1.61);
      for(const s of [-1,1])seams(g,rings,[[s*.070,1.09],[s*.148,1.215]],.008,dark,.008)
    }else if(id==='denim'){
      shirtCollar(g,rings,ma);band(g,rings,y0,y0+.030,ma);
      for(const s of [-1,1]){
        seams(g,rings,[[s*.052,1.57],[s*.193,1.515]],.0028,p.stitch,.008);
        seams(g,rings,[[s*.109,y0+.035],[s*.102,1.24],[s*.111,1.40]],.0028,p.stitch,.009);
        patchPocket(g,rings,s,1.426,ma,true);
      }
      for(let i=0;i<6;i++)button(g,rings,.048,1.035+i*.10,metal,.006)
    }else if(id==='blazer'||id==='trench'){
      lapels(g,rings,ma,id==='trench');
      for(const s of [-1,1]){
        const y=id==='trench'?1.14:1.16;
        patch(g,rings,[[s*.072,y+.025],[s*.153,y+.025],[s*.153,y-.007],[s*.072,y-.007]],ma,.011,true);
        seams(g,rings,[[s*.072,y+.025],[s*.153,y+.025]],.003,thread,.015)
      }
      if(id==='blazer'){
        seams(g,rings,[[-.148,1.454],[-.080,1.454]],.0043,thread,.009);
        button(g,rings,.041,1.33,metal,.008);button(g,rings,.041,1.225,metal,.008)
      }else {
        for(const s of [-1,1])for(let i=0;i<3;i++)button(g,rings,s*.073,1.180+i*.100,metal,.0085);
        band(g,rings,1.17,1.205,ma,.010);
        const [x,y,z]=surface(rings,.045,1.188,.019);box(g,x,y,z,.036,.027,.008,metal);box(g,x,y,z+.007,.022,.014,.008,ma,meta)
      }
    }else if(id==='puffer'){
      zipper(g,rings,y0+.012,1.602);
      roundCollar(g,rings,ma);
      for(const y of [1.045,1.15,1.27,1.43,1.53]){
        const rx=sample(rings,y)[1]*.91;
        for(const s of [-1,1])seams(g,rings,Array.from({length:7},(_,i)=>[s*(.016+(rx-.016)*i/6),y]),.0033,dark,.004);
        seams(g,rings,Array.from({length:13},(_,i)=>[-rx+rx*i/6,y]),.0028,thread,.003,true)
      }
      for(const s of [-1,1])seams(g,rings,[[s*.065,1.10],[s*.143,1.225]],.0047,dark,.010);
    }
  }
}
