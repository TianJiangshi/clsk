import { PI, cos, sin, out, ease, pulse, mix, clamp, tint, path, blade, stamp, glow, surface, rng, ellipse } from "./brush.js";

import { dragonLimbs } from "./claws.js";
import { currents } from "./energy.js";

// The backbone is sampled along the incoming diagonal in camera space.
// A transverse wave travels from neck to tail. Its displacement is perpendicular
// to the rail so that no section can overtake the head or turn back on itself.
export function spine(pose,t) {
    const {route,entry}=pose;
    const bank=ease(t,.517,.978)*(1-ease(t,2.279,2.874))*(pose.dive?0:1);
    const steep=ease(pose.hoverY,.452,.58);
    const slope=mix(pose.dir>0?route*.18:route*.897,pose.dir>0?-.156:.202-.311*steep,bank);
    const neckHeading=pose.neckHeading-bank*(pose.dir>0?.144:.26*steep);
    const n=222;
    const rows=[];
    const phase=(t-.56)*4.765+pose.travel*4.41;
    const length=3.092;
    let px=0,py=0,depth=0;
    for(let i=0;i<=n;i++) {
        const u=i/n, s=u*length;
        const amp=ease(s,pose.dir>0?.294:.103,.821)*(.153+.016*sin(phase*.72))*(.63+.37*entry);
        const lag=s*3.71-phase;
        const off=amp*(sin(lag)+.14*sin(lag*1.93+.8))-.054*sin(s*3.1)*ease(s,0,.58);
        const z=.243*s+.052*sin(s*4.55-phase-.8)*ease(s,0,.45);
        // Integrate the projected tangent, keeping each vertebra at a fixed distance
        // behind its predecessor as the wave tightens and opens.
        if(i) {
            const prev=rows[i-1];
            const d=s-prev.s,theta=Math.atan2(off-prev.off,d);
            const step=d*1.106*(2/(2+.66*z));
            const follow=ease(pose.distance/pose.size-s,-.446,.603);
            const flow=mix(neckHeading,mix(slope,pose.departure,follow),ease(s,.034,pose.dir>0?.571:.938));
            const tangent=clamp(flow+theta,Math.min(route-1.186,-.62),Math.max(route+1.155,1.816));
            px-=step*cos(tangent);
            py+=step*sin(tangent);
            depth+=step*(z-prev.z)/d;
        }
        // Keep the chest, belly and pelvis full. Start the long fall in girth
        // behind the hips. The final stretch narrows into the brush at the tip.
        const girth=.112+.021*ease(u,.008,.145)-.007*ease(u,.23,.465)+.005*pulse(u-.564,.091);
        const taper=(1-.79*ease(u,.612,.95))*(1-.976*ease(u,.80,1));
        const rad=girth*taper*(1+.023*sin(19*u-5.4*t)+.027*pose.charge*pulse(u-.192,.145))/(1+.108*z);
        rows.push({x:px,y:py,z:depth,rad,u,s,off});
    }
    for(let i=0;i<=n;i++) {
        const a=rows[Math.max(0,i-1)], b=rows[Math.min(n,i+1)], c=rows[i];
        const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
        const l=Math.hypot(dx,dy)||1, pitch=dz/Math.hypot(dx,dy,dz);
        const screenX=pose.neckX-c.x*pose.size,screenY=pose.neckY+c.y*pose.size;
        const pad=pose.size*(.111+2.35*c.rad);
        c.inView=screenX>-pad&&screenY>-pad&&screenX<pose.width+pad&&screenY<pose.height+pad;
        c.dx=dx/l; c.dy=dy/l;
        c.nx=-dy/l; c.ny=dx/l;
        c.bx=c.dx*pitch; c.by=c.dy*pitch;
        c.pos=(q,v=0)=>[c.x+c.rad*(c.nx*q+c.bx*v),c.y+c.rad*(c.ny*q+c.by*v)];
    }
    return rows;
}

const enamel=["#684721","#be8438","#f7d989","#714828","#f5cd72","#fff6c5","#b36d21"];
const lacquer=["#140e0b","#312817","#2d3226","#333635","#192827","#0e1c1b","#071214","#15201d"];
// Relief on a single gilded plate, painted once at a series of incident light angles.
// The plates themselves are placed on the moving cross sections by flank().
export function scales() {
    return surface(96*6,64*6,g=>{
      for(let i=0;i<36;i++) {
        g.save();
        g.translate((i%6)*96, Math.floor(i/6)*64);
        g.beginPath(); g.rect(0,0,96,64); g.clip();
        const gold=i>=26, light=gold?(i-26)/9:i/25;
        const r=rng(4567);
        const tone=(lo,hi,p=light)=>"rgb("+lo.map((k,j)=>Math.round(mix(k,hi[j],p))).join(",")+")";
        const dark=gold?"#321606":"#000909";
        const middle=gold?tone([87,46,23],[220,163,65]):tone([14,20,28],[71,84,96]);
        const lit=gold?tone([184,99,30],[255,246,177]):tone([28,35,49],[185,194,192]);
        const rim=gold?tone([185,114,46],[255,249,198]):tone([39,44,57],[181,187,173]);
        const rimLight=gold?tone([151,92,29],[255,255,208],Math.min(1,light+.07)):tone([94,89,79],[231,226,198]);
        g.lineJoin="round";g.lineCap="round";
        g.beginPath();
        g.moveTo(1,7);g.quadraticCurveTo(49,-5,73,12);g.quadraticCurveTo(85,19,92,31);
        g.bezierCurveTo(76,56,48,62,4,56);g.quadraticCurveTo(0,43,1,7);g.closePath();
        g.fillStyle=tint(g,27,4,57,64,[dark,middle,lit,middle,dark]);g.fill();
        g.save();g.clip();
        const glint=g.createRadialGradient(66,25,0,60,30,36);
        glint.addColorStop(0,"rgba(255,237,183,"+(.072+.48*light**2)+")");
        glint.addColorStop(1,"rgba(202,159,114,0)");
        g.fillStyle=glint;g.fillRect(0,0,96,64);
        for(let k=0;k<77;k++){
            const u=r(), v=r(), x=19+u*75, y=4+55*v;
            g.globalAlpha=.08+r()*.49;
            ellipse(g,x,y,.34+r()**3*3.6,.29+r()*.61,(v-.5)*1.79,k%3===1?"#070c0c":lit);
        }
        g.globalAlpha=.74;
        g.strokeStyle=tint(g,45,6,66,51,[dark,rimLight,dark]);g.lineWidth=1.6;
        for(let j=0;j<2;j++) {
            g.beginPath();g.moveTo(23,10+3*j);g.bezierCurveTo(46,8+4*j,72,17,83-6*j,31);
            g.quadraticCurveTo(68,48-j*8,41,52-j*6);g.stroke();
            g.globalAlpha=.31;
        }
        g.globalAlpha=.48;
        path(g,[[19,27],[57,25],[87,31],[56,32]],lit);
        g.restore();
        g.beginPath();g.moveTo(3,7);g.quadraticCurveTo(49,-5,73,12);g.quadraticCurveTo(85,19,92,31);
        g.bezierCurveTo(76,56,48,62,4,56);
        g.strokeStyle="#130e0b";g.lineWidth=7.1;g.stroke();
        g.strokeStyle=tint(g,34,10,50,58,[rim,lit,rim,rimLight,"#6b3818"]);g.lineWidth=4.4;g.stroke();
        g.beginPath();g.moveTo(44,4);g.quadraticCurveTo(80,6,92,31);g.quadraticCurveTo(76,51,57,54);
        g.strokeStyle=tint(g,59,3,84,45,["#ffe5a600",rimLight,rim,"#ffe5a600"]);g.lineWidth=2.6;g.stroke();
        ellipse(g,78,19,5.3,1.16,.72,rimLight);
        g.restore();
      }
    });
}
function flank(g,art,rows,start,end,t,lite) {
    const section=rows.slice(start,end+1), n=rows.length-1;
    if(!section.some(s=>s.inView))return;
    const strip=(lo,hi,ink)=>{
        const ps=section.map(s=>s.pos(lo,Math.sqrt(1-lo*lo)));
        for(let j=section.length-1;j>=0;j--) ps.push(section[j].pos(hi,Math.sqrt(1-hi*hi)));
        path(g,ps,ink);
    };
    strip(-1,1,"#10191c");
    const underside=tint(g,-.42,.12,1.28,.91,enamel);
    strip(-1,-.62,underside);
    strip(.75,1,"#875827");
    // Oblique rows overlap like roof tiles. Shade across the cylinder, glint along its rim.
    const columns=lite?5:7;
    for(let k=0;k<columns;k++) {
        const lo=-1.44+2.91*(k/columns), hi=-1.44+2.91*((k+1)/columns);
        const z1=sin(lo), z2=sin(hi);
        strip(z1,z2,lacquer[Math.floor(k*8/columns)]);
    }
    // The transverse basis is constant for each column. Project straight into
    // the active camera so a row of tiles needs no per-scale state stack.
    const tiles=art.plates,view=g.getTransform();
    const arc=Array.from({length:columns},(_,j)=>{
        const a=-1.44+2.91*(j/columns),b=-1.44+2.91*((j+1)/columns);
        return {angle:.5*(a+b),ac:cos(a),as:sin(a),bc:cos(b),bs:sin(b)};
    });
    g.save();
    for(let i=end-1;i>=start;i-=lite?3:2) {
        const s=rows[i],next=rows[Math.min(n,i+(lite?3:2))];
        const u=i/n;
        if(u>.94||!s.inView)continue;
        const twist=.14*sin(19*u-2.9*t);
        const glint=.34*sin(12*u-t*4.4);
        const wave=pulse(u-.28-.29*sin(t*4.1-1.14),.063);
        for(let j=0;j<columns;j++) {
            const {angle,ac,as,bc,bs}=arc[j];
            const p=s.pos(as,ac),q=s.pos(bs,bc);
            const center=s.pos(sin(angle),cos(angle));
            const tip=next.pos(sin(angle+twist*.066),cos(angle+twist*.066));
            const seed=art.dice[i+13*j][3];
            const stagger=((j&1)?.23:-.20)+.079*(seed-.5);
            const dx=tip[0]-center[0],dy=tip[1]-center[1];
            const shimmer=.5+.5*sin(u*33-t*5.18+j*.69);
            const sp=Math.max(0,cos(angle+.42+glint));
            const light=clamp(.095+.167*shimmer+.63*sp**6+.24*wave+.24*(seed-.5)+.106*cos(79*u+j*7),0,1);
            const idx=j===0||j===columns-1 ? 26+Math.round(light*9) : Math.round(light*25);
            g.setTransform(view.a*dx/54,view.d*dy/54,view.a*(q[0]-p[0])/48,view.d*(q[1]-p[1])/48,
                view.e+view.a*(center[0]+dx*stagger),view.f+view.d*(center[1]+dy*stagger));
            g.drawImage(tiles,(idx%6)*96,Math.floor(idx/6)*64,96,64,-38,-31.5,96,64);
        }
    }
    g.restore();
    for(const q of [-1,-.83,.81,.97]) {
        const ps=section.map(s=>s.pos(q,Math.sqrt(1-q*q)));
        path(g,ps,q===-.83?"#482618":underside,q===-.83?.0032:.0058);
    }
    // Dorsal fins bend with the spine. Each fin is a hooked, three-ridged blade.
    for(let i=end-1;i>=start;i-=lite?6:5) {
        const j=rows[i], s=j.rad, lift=.88+.14*sin(t*6-i*.32);
        if(j.u>.84||!j.inView)continue;
        g.save();
        g.transform(j.dx,j.dy,j.nx,j.ny,j.x,j.y);
        g.scale(s,s);
        const f=1.0+lift*(.6+.2*cos(i*2))*(1-j.u*.7);
        const z=1.16+sin(t*4.5-i*.33)*.14;
        g.fillStyle=tint(g,.12,.83,.56,f,["#262832","#6c6657","#d4b46c","#f4efdb"]);
        g.beginPath();g.moveTo(-.45,.77);g.bezierCurveTo(-.17,.96,.04,f,z,f+.12);
        g.quadraticCurveTo(.69,f-.1,.62,1.02);g.quadraticCurveTo(.15,.73,-.45,.77);g.fill();
        g.strokeStyle="#f9ce75";g.lineWidth=.027;g.stroke();
        g.fillStyle="#57351d";g.beginPath();g.moveTo(-.16,.88);g.quadraticCurveTo(.31,f-.10,z*.85,f+.035);
        g.quadraticCurveTo(.34,f-.12,.28,1);g.fill();
        g.restore();
    }
}

// Groups of brush-like flames rise from the dorsal ridge. The wave down the back
// reaches the tip after the head has moved, leaving the body free to turn under it.
function crest(g,art,rows,t,lite) {
    const feather=(index,phase,reach,lift,thick,light)=>{
        const s=rows[index],bits=16;
        const count=rows.length-1;
        const pts=[],widths=[];
        const angle=t*6.65-index*.097+phase;
        for(let j=0;j<=bits;j++) {
            const u=j/bits, station=index+reach*u;
            const k=Math.min(Math.floor(station),count-1);
            const frac=Math.min(1,station-k);
            const a=rows[k],b=rows[k+1];
            const side=mix(a.rad,b.rad,frac);
            const end=station>count?(station-count)*.012:0;
            const wave=sin(u*5.29+angle)*.31+u*.18*sin(t*7-u*8.2+phase);
            const distance=side*.81+s.rad*lift*u*(1.46-.72*u+wave);
            pts.push([mix(a.x,b.x,frac)+distance*mix(a.nx,b.nx,frac)+b.dx*end,mix(a.y,b.y,frac)+distance*mix(a.ny,b.ny,frac)+b.dy*end]);
            widths.push(s.rad*thick*(.66+.28*sin(u*7+phase))*(.27+sin(u*PI)**.73)*(1-u**1.8));
        }
        const start=pts[0],end=pts[bits];
        const ink=tint(g,...start,...end,light?
            ["#45362c00","#d2c1979e","#fbefc7","#fff7de","#eed699aa"]:
            ["#1c262d00","#695d4fae","#b09e75d7","#eee2bde8","#fffad150"]);
        blade(g,pts,widths,ink);
        if(thick>.19)blade(g,pts,widths.map(n=>n*.31),"#fff6c79e");
    };
    for(const i of [8,14,26,35,49,59,77,84,103,114,128,146,158,177]){
        if(!rows[i].inView&&!rows[i+11].inView&&!rows[i+24].inView)continue;
        const [a,b,c,d]=art.dice[118+i],len=10+8*b;
        const power=1.16+.38*sin(t*5-i*.147)+.32*c;
        feather(i,6*d,len,power,.28+.23*a,false);
        if(!lite) {
            feather(i+3,6*d+.81,len*.86,power*.92,.115+.14*d,true);
            feather(i-2,6*d+.51,len*1.37,power*1.28,.053+.07*c,true);
        }
    }
    for(let j=0;j<(lite?6:12);j++){
        const [a,b,c,d]=art.dice[329+j];
        feather(194+Math.floor(j*.5),d*6,39+23*a,(j%2?1:-1)*(2+6*b),.35+.38*c,j%3!==1);
    }
}

export function serpent(g,art,pose,t,lite,rows) {
    const n=rows.length-1;
    g.save();
    g.translate(pose.neckX,pose.neckY); g.scale(-pose.size,pose.size);
    g.lineJoin="round";
    const tail=rows[n];
    // Echoing wet and dry strands follow the travelling wave down the tail.
    if(!lite) {
        for(let k=0;k<6;k++) {
            const line=rows.map(j=>j.pos(sin(k*13)*1.19+(.31+1.68*j.u)*sin(j.u*18-4*t+k*4)*.41,.15));
            blade(g,line,rows.map(j=>.0005+.0017*(1-j.u)),k%4?"rgba(242,186,83,.48)":"rgba(192,255,237,.62)");
        }
    }
    stamp(g,art.blot,tail.x,tail.y,.81,.23,Math.atan2(tail.dy,tail.dx),.36);
    dragonLimbs(g,art,rows,pose,t,true,lite);
    crest(g,art,rows,t,lite);
    g.globalAlpha*=.94;
    flank(g,art,rows,135,n,t,lite);
    g.globalAlpha/=.94;
    flank(g,art,rows,0,136,t,lite);
    for(const f of [-.95,.85]) {
        const pts=rows.slice(0,156).map(s=>s.pos(f, .23));
        const colors=tint(g,.5,.15,-.58,.6,["#735025","#fff9c9","#be8229","#ffee98","#975d1b"]);
        blade(g,pts,pts.map((p,i)=>(.002+.005*pulse(i-49-36*sin(t*4),24))*(1-i*.005)),colors);
    }
    currents(g,art,rows,t,lite);
    dragonLimbs(g,art,rows,pose,t,false,lite);
    // Moving glints along the nearest point of the arc.
    for(let i=0;i<4;i++) {
        const u=(t*47+i*31)%135, s=rows[Math.floor(u)];
        const pt=s.pos(.82,.6);
        glow(g,art.gold,pt[0],pt[1],.13,.083,.29+.12*cos(t*7+i));
    }
    g.restore();
}
