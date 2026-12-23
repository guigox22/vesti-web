// Original Vesti Studio modular clothing. Each catalog entry is a distinct
// procedural silhouette, with details separate from the selectable fabric tint.
// Garments are shared by both Studio bodies; the fit adjusts to hip proportions.
export const studioBottoms = Object.freeze({
  cargo: {label:'Calça cargo',color:'#67705a'},
  jogger: {label:'Calça jogger',color:'#555666'},
  tailored: {label:'Calça de alfaiataria',color:'#343b4c'},
  wideleg: {label:'Calça wide leg',color:'#7090a6'},
  denimshorts: {label:'Short jeans',color:'#537da0'},
  bermuda: {label:'Bermuda de sarja',color:'#bcaa84'},
  skirt: {label:'Saia plissada',color:'#68627f'},
  midiskirt: {label:'Saia midi',color:'#b17370'}
});
export const studioFootwear = Object.freeze({
  hightop: {label:'Tênis de cano alto',color:'#a65a64'},
  skate: {label:'Tênis skate',color:'#4e5767'},
  sport: {label:'Tênis esportivo',color:'#7d90aa'},
  oxford: {label:'Sapato Oxford',color:'#553a32'},
  loafer: {label:'Mocassim',color:'#92634d'},
  hiking: {label:'Bota de trilha',color:'#8c7361'},
  sandal: {label:'Sandália',color:'#aa795d'},
  slides: {label:'Chinelo slide',color:'#6e8192'}
});
export const studioSocks = Object.freeze({
  none: {label:'Sem meias',color:'#e8e6df'},
  ankle: {label:'Meia soquete',color:'#e8e6df'},
  crew: {label:'Meia cano médio',color:'#dad9d1'},
  striped: {label:'Meia esportiva listrada',color:'#e3e5dc'},
  knee: {label:'Meia cano alto',color:'#3f495c'}
});

export function addStudioLower(ctx){
  const {THREE,root,pelvis,female,helpers,palette}=ctx;
  const {M,tint,variant,mesh,ell,loft,tube,box,walkPart}=helpers;
  const {skin,sole,rubber,trim,dark,stitch,metal,black}=palette;
  const bottoms={vesti_category:'bottom'}, shoes={vesti_category:'footwear'}, socks={vesti_category:'socks'};
  const hip=female?1.13:1;
  const seam=M('#86919a','Stitching'), zipper=M('#b1a9a0','Zipper',.45), piping=M('#d7d4cb','Piping');

  // Lower skin is inside each short/skirt variant: never appears through pants.
  // Skin inherits the avatar's live complexion material, not a clothing tint.
  const legSkin=(g,s,end=.72)=>{
    const x=s*.10;
    const rings=[[.155,.043,.042,0,x],[.27,.050,.045,0,x],[.45,.071,.061,0,x],[.58,.070,.064,0,x],[.70,.079,.077,0,x],[.83,.091,.086,0,x],[.98,.082,.085,0,x]];
    const chosen=rings.filter(r=>r[0]<end);
    const next=rings.find(r=>r[0]>=end);
    if(next)chosen.push([end,...next.slice(1)]);
    loft(g,chosen.map(([y,w,d,z,c])=>[y,w*(female?(y>.67?1.1:.94):1),d,z,c*(female&&y>.67?1.06:1)]),skin);
  };
  const belt=(g,ma,y=1.027,w=.173)=>{
    loft(g,[[y-.022,w*hip,.109,0,0,.78],[y+.019,(w-.006)*hip,.107,0,0,.78]],ma,bottoms);
    ell(g,0,y-.004,.111,.012,.010,.005,metal);
    tube(g,[[0,y-.018,.113],[0,y-.064,.112],[.007,y-.09,.107]],.0022,dark);
  };

  for(const [id,item] of Object.entries(studioBottoms)){
    const g=variant(pelvis,'bottom',id), ma=tint('bottom',item.color,id);
    if(id==='skirt'||id==='midiskirt'){
      const short=id==='skirt',end=short?.65:.39,spread=short?.243:.196;
      // Alternating radial fold depth generates genuine pleats, not painted lines.
      const rings=[[end,spread,.149,.002],[end+.018,spread-.003,.147,.002],[.87,.212,.126,0],[.98,.184,.111,0],[1.042,.164,.104,0]];
      const positions=[],indices=[],N=72;
      for(const [y,w,d,z] of rings)for(let i=0;i<N;i++){
        const a=2*Math.PI*i/N,fold=short?1-.075*(1+Math.cos(a*12))*(1-(y-end)/(1.042-end)) : 1-.027*(1+Math.cos(a*8));
        positions.push(Math.sin(a)*w*hip*fold,y,z+Math.cos(a)*d*fold);
      }
      for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){
        const a=j*N+i,b=j*N+(i+1)%N;indices.push(a,b,a+N,b,b+N,a+N);
      }
      // Thin, inward-folded lining prevents a visible one-sided hem.
      for(let i=0;i<N;i++){
        const p=i*3;positions.push(positions[p]*.95,end+.008,positions[p+2]*.94);
      }
      const inner=rings.length*N;
      for(let i=0;i<N;i++){const b=(i+1)%N;indices.push(i,inner+i,b,b,inner+i,inner+b);}
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
      mesh(g,geo,ma,0,0,0,bottoms);
      for(const s of [-1,1])legSkin(walkPart(g,s),s,.96);
      belt(g,ma,1.033,.167);
      if(short){
        for(const s of [-1,1])tube(g,[[s*.036,.99,.111],[s*.066,.84,.129],[s*.089,.65,.137]],.0022,seam);
      }else{
        tube(g,[[-.016,.99,.114],[-.024,.79,.136],[-.026,.53,.149],[-.027,.412,.151]],.0026,seam);
      }
      continue;
    }
    // Shared hip block, matching Studio's original leg and waist coordinates.
    loft(g,[[.916,.151,.089,0,0,.81],[.959,.182,.112,-.001,0,.78],[1.02,.181,.113,0,0,.82],[1.047,.165,.105,0,0,.82]].map(([y,w,d,z,x,p])=>[y,w*hip,d,z,x,p]),ma,bottoms);
    belt(g,ma);
    const shorter=id==='denimshorts'||id==='bermuda',end=id==='denimshorts'?.705:id==='bermuda'?.545:id==='jogger'?.20:.15;
    const styles={
      cargo:[[.15,.079,.072],[.20,.081,.072],[.41,.094,.078],[.58,.108,.093],[.74,.117,.098],[.874,.115,.10]],
      jogger:[[.20,.059,.056],[.23,.064,.061],[.41,.09,.078],[.58,.105,.091],[.74,.119,.100],[.874,.116,.101]],
      tailored:[[.15,.064,.059],[.20,.069,.064],[.41,.078,.069],[.58,.098,.082],[.74,.108,.092],[.874,.106,.098]],
      wideleg:[[.15,.102,.096],[.20,.106,.097],[.41,.11,.095],[.58,.115,.100],[.74,.119,.104],[.874,.115,.103]],
      denimshorts:[[.705,.109,.092],[.745,.114,.096],[.874,.115,.103]],
      bermuda:[[.545,.095,.081],[.585,.101,.087],[.74,.116,.1],[.874,.115,.103]]
    };
    for(const s of [-1,1]){
      const leg=walkPart(g,s),x=s*.1;
      loft(leg,[...styles[id],[.975,.094,.098]].map(([y,w,d])=>[y,w*(female?(y>.67?1.1:.94):1),d,.003,x*(female&&y>.67?1.06:1),.88]),ma,bottoms);
      if(shorter||id==='jogger')legSkin(leg,s,end+.056);
      if(id==='cargo'){
        const out=x+s*(female?.100:.103);
        // Cargo pocket includes gusset, overlapping flap, closure snap and top stitch.
        loft(leg,[[.60,.028,.045,.02,out],[.65,.034,.054,.022,out,.55],[.744,.037,.057,.022,out,.55],[.760,.025,.047,.022,out]],ma,bottoms);
        ell(leg,out,.750,.059,.035,.025,.028,ma,bottoms);
        ell(leg,out,.744,.080,.006,.006,.003,metal);
        tube(leg,[[out-s*.025,.72,.075],[out-s*.021,.62,.067],[out+s*.020,.62,.067],[out+s*.029,.719,.075]],.0023,seam);
      }
      if(id==='jogger'){
        loft(leg,[[.192,.056,.054,0,x],[.233,.065,.060,0,x]],ma,bottoms);
        for(let i=0;i<8;i++){const a=2*Math.PI*i/8;tube(leg,[[x+Math.sin(a)*.056,.195,Math.cos(a)*.054],[x+Math.sin(a)*.064,.227,Math.cos(a)*.060]],.0015,dark);}
        tube(leg,[[s*.165,.965,.071],[s*.157,.92,.085],[s*.132,.895,.105]],.0024,seam);
      }
      if(id==='tailored'){
        tube(leg,[[x,.161,.061],[x,.38,.073],[x,.58,.087],[x,.75,.099],[x,.867,.104]],.0027,ma,bottoms);
        tube(leg,[[x+s*.065,.957,.076],[x+s*.046,.90,.099],[x+s*.025,.885,.104]],.0026,dark);
      }
      if(id==='wideleg'){
        tube(leg,[[x+s*.098,.16,.011],[x+s*.106,.41,.020],[x+s*.106,.59,.03],[x+s*.111,.80,.05],[x+s*.083,.96,.068]],.003,seam);
        loft(leg,[[.15,.102*(female?.94:1),.096,.003,x],[.18,.105*(female?.94:1),.098,.003,x]],ma,bottoms);
      }
      if(shorter){
        const w=(id==='bermuda'?.095:.112)*(female?(end>.67?1.1:.94):1),d=id==='bermuda'?.081:.092,c=x*(female&&end>.67?1.06:1);
        loft(leg,[[end-.003,w,d,.003,c],[end+.025,w+.004,d+.003,.003,c]],ma,bottoms);
        if(id==='denimshorts'){
          tube(leg,[[c+s*.068,end+.01,.077],[c+s*.028,end+.01,.092],[c-s*.035,end+.01,.088]],.0022,seam);
          tube(leg,[[s*.168,.955,.064],[s*.142,.924,.092],[s*.103,.913,.105]],.0025,seam);
          for(let i=0;i<4;i++)tube(leg,[[c-.035+i*.020,end+.006,.091],[c-.034+i*.020,end-.003-(i%2)*.006,.092]],.0014,piping);
        }else tube(leg,[[s*.165,.958,.077],[s*.141,.912,.095],[s*.11,.889,.104]],.0022,dark);
      }
    }
    if(id==='jogger')for(const s of [-1,1])tube(g,[[s*.008,1.034,.116],[s*.025,1.004,.118],[s*.02,.979,.119]],.0035,piping);
  }

  const ankleSkin=(g,x,open=false)=>{
    // Skin under low-top uppers, sandal straps and ankle gaps.
    loft(g,[[.051,.045,.054,-.016,x],[.102,.046,.051,-.012,x],[.145,.046,.044,-.001,x],[.181,.046,.047,0,x]],skin);
    if(open){
      loft(g,[[.027,.068,.132,.045,x,.76],[.043,.079,.140,.044,x,.7],[.060,.078,.139,.044,x,.75],[.084,.071,.124,.031,x,.85],[.103,.057,.089,.002,x]],skin);
      // Stylized toe shapes, integral foot silhouette with subtle divisions.
      for(let i=0;i<5;i++){
        const dx=(i-2)*.024*Math.sign(x),large=1-i*.085;
        ell(g,x+dx,.058,.159-.005*i,.015*large,.024*large,.031*large,skin);
      }
    }
  };

  for(const [id,item] of Object.entries(studioFootwear))for(const s of [-1,1]){
    const x=s*.103,g=variant(root,'footwear',id),ma=tint('footwear',item.color,id);g.userData.walkSide=s;
    const open=id==='sandal'||id==='slides',trail=id==='hiking',formal=id==='oxford'||id==='loafer',skate=id==='skate',sport=id==='sport',high=id==='hightop';
    const soleDepth=formal?.148:trail?.168:open?.152:.161,soleW=formal?.089:trail?.099:.095,upperStart=open?.03:formal?.045:.055;
    loft(g,[[.006,soleW-.010,soleDepth-.010,.043,x,.66],[.016,soleW,soleDepth,.043,x,.66],[upperStart-.005,soleW,soleDepth,.043,x,.68],[upperStart,soleW-.003,soleDepth-.004,.043,x,.72]],(formal||trail||open)?rubber:sole,shoes);
    if(sport||trail||skate||high){
      loft(g,[[.006,soleW-.007,soleDepth-.007,.043,x,.66],[.020,soleW+.001,soleDepth+.001,.043,x,.68]],rubber);
      for(let j=0;j<6;j++){
        const z=-.074+j*.048;
        for(const side of [-1,1])box(g,x+side*.078,.014,z,.020,.018,.029,rubber);
      }
    }
    ankleSkin(g,x,open);
    if(open){
      if(id==='slides'){
        // Broad arched slide band crosses the exposed forefoot.
        slideBand(g,x,.062,.100,.076,.086,ma,shoes);
        tube(g,[[x-.066,.078,.14],[x-.035,.133,.14],[x,.142,.14],[x+.035,.133,.14],[x+.066,.078,.14]],.0038,seam);
      }else{
        // Thin forefoot and instep bands, plus adjustable ankle strap and buckle.
        tube(g,[[x-.068,.055,.111],[x-.049,.105,.111],[x,.117,.111],[x+.049,.105,.111],[x+.069,.055,.111]],.013,ma,shoes);
        tube(g,[[x-.071,.057,.044],[x-.042,.116,.017],[x,.127,-.003],[x+.042,.116,-.023],[x+.072,.060,-.04]],.012,ma,shoes);
        tube(g,[[x-.039,.137,.016],[x-.051,.133,-.043],[x,.133,-.066],[x+.051,.133,-.043],[x+.039,.137,.016]],.009,ma,shoes);
        const buckle=box(g,x+s*.053,.131,-.018,.009,.021,.028,metal);buckle.rotation.z=s*.08;
      }
      continue;
    }
    const highY=high?.255:trail?.285:formal?.142:skate?.137:sport?.154:.155;
    loft(g,[[upperStart,.085,.148,.043,x,.72],[.082,.088,.150,.041,x,.74],[.109,.080,.133,.029,x,.82],[.135,.067,.092,.004,x,.85],[highY,.057,.063,-.008,x,.9]].filter((r,i,a)=>i===0||r[0]>a[i-1][0]),ma,shoes);
    if(high||trail){
      loft(g,[[.126,.064,.069,-.006,x],[.173,.064,.066,-.008,x],[highY-.023,.069,.069,-.007,x],[highY,.066,.066,-.007,x]],ma,shoes);
      loft(g,[[highY-.019,.070,.071,-.008,x],[highY,.068,.070,-.008,x]],trail?rubber:trim);
      // Heel pull tab and toe bumper.
      tube(g,[[x-.013,highY-.045,-.074],[x-.013,highY+.005,-.080],[x+.013,highY+.005,-.080],[x+.013,highY-.05,-.075]],.005,rubber);
    }
    if(trail||skate||high||sport){
      const toeMat=trail?rubber:high?sole:ma;
      ell(g,x,.077,.155,.081,.036,.047,toeMat,high||trail?undefined:shoes);
      tube(g,[[x-.071,.079,.109],[x-.053,.107,.126],[x,.112,.139],[x+.053,.107,.126],[x+.071,.079,.109]],.0034,trail?rubber:seam);
      const cnt=high||trail?6:4;
      for(let i=0;i<cnt;i++){
        const y=((high||trail)?.205:.141)-i*((high||trail)?.013:.011),z=((high||trail)?.063:.073)+i*((high||trail)?.012:.018);
        const w=.026+Math.min(i,3)*.003;
        for(const side of [-1,1])ell(g,x+side*w,y,z,.006,.005,.006,trail?metal:dark);
        if(i<cnt-1)tube(g,[[x-w,y,z],[x,y-.005,z+.010],[x+w+.002,y-((high||trail)?.013:.011),z+((high||trail)?.012:.018)]],.004,trim);
        tube(g,[[x-w,y,z],[x,y+.004,z+.003],[x+w,y,z]],.0037,high?sole:trim);
      }
    }
    if(sport||skate){
      for(const side of [-1,1]){
        // Unbranded sculpted side panels. No marks copied from footwear brands.
        tube(g,[[x+side*.081,.083,-.079],[x+side*.084,.091,-.013],[x+side*.081,.106,.025],[x+side*.071,.093,.09]],sport?.010:.006,sport?trim:seam);
        if(sport)tube(g,[[x+side*.086,.069,-.063],[x+side*.089,.070,.015],[x+side*.084,.069,.102]],.008,rubber);
      }
    }
    if(formal){
      tube(g,[[x-.077,.081,.097],[x-.054,.112,.129],[x,.12,.139],[x+.054,.112,.129],[x+.077,.081,.097]],.0026,dark);
      if(id==='loafer'){
        const band=ell(g,x,.122,.067,.069,.019,.025,ma,shoes);band.rotation.x=-.15;
        box(g,x,.14,.071,.046,.004,.012,metal);
      }else{
        for(let i=0;i<3;i++){
          const y=.136-i*.009,z=.054+i*.022;
          tube(g,[[x-.025,y,z],[x,y+.003,z+.005],[x+.025,y,z]],.0034,dark);
          for(const side of [-1,1])ell(g,x+side*.030,y,z,.004,.004,.004,metal);
        }
      }
    }
  }
  // Molded, closed ribbon mesh: arched across the forefoot and broad along z.
  function slideBand(g,x,y,z,w,d,ma,meta){
    const positions=[],index=[],n=16;
    for(let j=0;j<=n;j++){
      const a=Math.PI*j/n,px=x-w*Math.cos(a),py=y+.072*Math.sin(a);
      // Cross-section around the band (front, back, interior back/front).
      positions.push(px,py,z+d*.5,px,py,z-d*.5,px,py-.014,z-d*.5,px,py-.014,z+d*.5);
    }
    for(let j=0;j<n;j++)for(let k=0;k<4;k++){
      const a=j*4+k,b=j*4+(k+1)%4;index.push(a,a+4,b,b,a+4,b+4);
    }
    const i=n*4;index.push(0,1,2,0,2,3,i,i+2,i+1,i,i+3,i+2);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setIndex(index);geo.computeVertexNormals();
    mesh(g,geo,ma,0,0,0,meta);
  }

  // Separate layers permit socks with shorts, trousers, skirts or open shoes.
  // Tall socks intentionally hug the bare leg; they remain within pants fabric.
  variant(root,'socks','none');
  for(const [id,item] of Object.entries(studioSocks)){
    if(id==='none')continue;
    const g=variant(root,'socks',id),ma=tint('socks',item.color,id);
    for(const s of [-1,1]){
      const leg=walkPart(g,s),x=s*.10,wide=female?.94:1;
      const top=id==='ankle'?.178:id==='knee'?.574:id==='striped'?.358:.30;
      const rings=[[.033,.071,.140,.043,x,.8],[.056,.082,.147,.043,x,.74],[.082,.078,.142,.035,x,.78],[.103,.068,.099,.016,x],[.14,.049,.049,0,x],[.18,.046,.046,0,x],[.27,.053,.048,0,x],[.35,.066,.057,0,x],[.45,.075,.064,0,x],[.574,.074,.069,0,x]];
      const lower=rings.filter(r=>r[0]<top);
      const upper=rings.find(r=>r[0]>=top);
      const last=lower[lower.length-1],k=(top-last[0])/(upper[0]-last[0]);
      lower.push([top,...last.slice(1).map((a,i)=>a+(upper[i+1]===undefined?0:upper[i+1]-a)*k)]);
      loft(leg,lower.map(([y,w,d,z,c,p])=>[y,y>.13?w*wide:w,d,z,c,p]),ma,socks);
      const topR=lower[lower.length-1],r=topR[1]*wide+.002,dep=topR[2]+.002;
      loft(leg,[[top-.021,r,dep,0,x],[top,r,dep,0,x]],ma,socks);
      if(id==='striped'||id==='knee'){
        const stripe=id==='striped'?dark:trim;
        for(let i=0;i<2;i++){
          const y=top-.037-i*.020;
          loft(leg,[[y,r+.001,dep+.001,0,x],[y+.008,r+.001,dep+.001,0,x]],stripe);
        }
      }
    }
  }
}
