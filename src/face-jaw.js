// Lower-jaw motion in GLB rest space. The center is near the mandibular
// condyle rather than the chin. Both head and adjoining neck use exactly
// the same field, preserving their seam. It is a weighted hinge, not a jaw
// bone in the original human scan.
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function mouthSeamY(profile,x){
 const a=(profile.mouthX-.002*profile.scaleX);
 return profile.mouthY+(.0011-.0011*Math.min(1,Math.abs(x)/a)**2)*profile.scaleY;
}
export function jawOpenDelta(p,x,y,z){
 const sx=p.scaleX,sy=p.scaleY;
 const lateral=1-smooth((Math.abs(x)/sx-.037)/.031);
 const lower=1-smooth((y-mouthSeamY(p,x)+.00085*sy)/(.0017*sy));
 const neck=smooth((y-p.mouthY+.074*sy)/(.030*sy));
 const frontal=smooth((z-p.front+.024)/.035);
 const weight=lateral*lower*neck*frontal;
 if(!weight)return [0,0,0];
 const py=p.eyeY-.016*sy,pz=p.front-.025*sx,angle=.083;
 const dy=y-py,dz=z-pz;
 return [0,((Math.cos(angle)-1)*dy-Math.sin(angle)*dz)*weight,(Math.sin(angle)*dy+(Math.cos(angle)-1)*dz)*weight];
}
