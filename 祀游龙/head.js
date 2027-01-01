import { PI, sin, cos, pulse, surface, tint, blade, cubic, glow, spark } from "./brush.js";

// Anatomical anchors measured on the two views of the same skull. Each view uses
// the same units for the eye sockets, lower-jaw hinge and ray leaving the throat.
export const PROFILE={
    w:1672,h:941,unit:1496,pivot:[1072,565],throat:[1443,683],hinge:[1223,650],
    eyes:[[1217,516,48,.384],[1264,572,32,.298]],
    seam:"M1158 672 Q1236 642 1304 657 L1366 683 L1680 698 L1680 970 L1177 970 Q1298 802 1158 672Z"
};
export const DIVING={
    w:1254,h:1254,unit:1472,pivot:[690,696],throat:[749,1053],hinge:[634,884],
    eyes:[[665,761,41,.861],[670,832,27,.762],[874,795,23,-.93],[863,850,16,-1.058]],
    seam:"M625 887 Q674 950 711 1001 Q773 1052 845 1072 L926 1260 L538 1260 Q677 1033 625 887Z"
};

// Cut only along the mouth's natural seam. The skull and jaw remain rigid and
// rotate around distinct joints. The mane, whiskers, rim and spine move separately.
export function splitHead(image,spec) {
    if(!image)return null;
    const {w,h}=spec,mask=new Path2D(spec.seam);
    const skull=surface(Math.ceil(w/2),Math.ceil(h/2),g=>{
        g.imageSmoothingQuality="high";g.scale(g.canvas.width/w,g.canvas.height/h);
        const frame=new Path2D();frame.rect(0,0,w,h);frame.addPath(mask);
        g.clip(frame,"evenodd");g.drawImage(image,0,0,w,h);
    });
    const x=spec===DIVING?512:1110, y=spec===DIVING?855:625;
    const jaw=surface(Math.ceil((w-x)/2),Math.ceil((h-y)/2),g=>{
        g.imageSmoothingQuality="high";g.scale(g.canvas.width/(w-x),g.canvas.height/(h-y));
        g.translate(-x,-y);g.clip(mask);g.drawImage(image,0,0,w,h);
    });
    return {skull,jaw,x,y,spec};
}
function gildedEyes(g,art,marks,t,p){
    const power=pulse(t-1.04,.091)+.72*pulse(t-2.01,.145);
    for(let i=0;i<marks.length;i++) {
        const [x,y,r,a]=marks[i];
        g.save();g.translate(x,y);g.rotate(a);
        const q=.74+.077*sin(13.8*t-i*.93)+power*.17;
        glow(g,art.gold,0,0,2.32*r,r*1.31,q*.56);
        const sheet=tint(g,-r,0,r,0,["#ed9d20","#ffe683","#fff9c8","#fff6b0","#ffc53b"]);
        // A second, brighter glint runs down into the lower pair as the breath builds.
        const run=sin(t*6.2-i*.88),w=r*(.84+.042*run);
        g.beginPath();g.moveTo(-w,0);g.quadraticCurveTo(-r*.09,-r*.54,w,0);
        g.quadraticCurveTo(0,r*.532,-w,0);g.closePath();g.fillStyle=sheet;g.fill();
        glow(g,art.ivory,w*.23*run,0,r*.98,r*.37,.91);
        if(power>.02){
            g.rotate(-a);
            glow(g,art.gold,0,0,r*(2.4+power),r*.1,power*.62);
            spark(g,art,0,0,r*(i%2?.9:1.4),-.08,power*.67);
        }
        g.restore();
    }
}

function ribbon(g,pa,pb,width,colors,thread) {
    const pts=[],ww=[];
    for(let i=0;i<=46;i++){
        const u=i/46;
        pts.push(i<23?cubic(pa,u*2):cubic(pb,2*u-1));
        ww.push(width*(.61+.41*sin(PI*u))*(1-u**2.4));
    }
    if(thread)blade(g,pts,ww.map(w=>w*1.48),"rgba(20,25,23,.94)");
    blade(g,pts,ww,colors);
    if(thread)blade(g,pts,ww.map(w=>w*.33),"#ffe9aa");
}
function feelers(g,p,t,far) {
    const beat=sin(t*5.73+(far?1.3:-.35)),lag=cos(t*6.7+(far?.6:0));
    const lean=sin(p.angle)*41+beat*20;
    const gold=tint(g,300,485,1332,1081,["#d4c18a","#50482c","#eed695","#605531","#f9e7a3"]);
    if(p.dive) {
        if(far) {
            ribbon(g,[840,1040,922,966,1049,967,1125,984+beat*69],
                [1125,984+beat*69,1236,1011+beat*69,1217+lag*43,810+lean,1112,805+lean],6.2,gold,true);
        } else {
            const x=340+78*lag,y=958+56*beat;
            ribbon(g,[766,1043,564,987,546,y-29,x,y],
                [x,y,134+62*lag,y+29,186+84*lag,766-lean,57,745-lean],7.6,gold,true);
        }
    } else if(far) {
        ribbon(g,[1554,608,1720,559+50*beat,1633,349,1507,334+lean],
            [1507,334+lean,1381,319+2*lean,1404+lag*98,138,1591,153-lean],6.1,gold,true);
    } else {
        const y=697+beat*89, x=782+35*lag;
        ribbon(g,[1559,611,1380,599,1205,y+75,x,y],
            [x,y,359,y-75,386,890-lag*76,133,819+beat*88],7.7,gold,true);
    }
}
function flyingHair(g,p,t,lite) {
    const colors=tint(g,113,152,960,661,["#b7b38e10","#b2b4a48d","#e4e7dbcc","#65746c"]);
    const pale=tint(g,-54,28,514,420,["#ffefb800","#fbd08785","#ffecbd","#c49f5a"]);
    for(let i=0;i<(lite?6:12);i++) {
        const side=i%2?1:-1,phase=6.8*t+i*5.26;
        const wave=sin(phase)*46,wind=cos(phase*.84)*68,a=1.18+(i%4)*.62;
        if(p.dive) {
            const x=647+side*(240+i*7)+wind, y=356+14*i+wave;
            ribbon(g,[682,662,547+side*444,567,x,y+211,x,y],
                [x,y,x,y-211,702+side*244-wind,72+18*i,671+side*343,159+17*i+wind],a,i%4?colors:pale,false);
        } else {
            const y=222+i*34+wave;
            ribbon(g,[994,529,730,y-45,532,y+wind,370,y],
                [370,y,208,y-wind,-4+wind,136+51*i,-148+i*13,222+i*42+wave],a,i%4?colors:pale,false);
        }
    }
}

export function dragonHead(g,art,p,t,lite) {
    const rig=p.dive?art.dive:art.profile;
    if(!rig)return;
    const {spec,skull,jaw}=rig;
    const scale=p.size/spec.unit;
    g.save();g.translate(p.x,p.y);g.scale(p.dir*scale,scale);g.rotate(p.angle);
    g.translate(-spec.pivot[0],-spec.pivot[1]);
    flyingHair(g,p,t,lite);
    feelers(g,p,t,true);
    const [hx,hy]=spec.hinge;
    const jawAngle=(p.dive?-.115:-.251)*(1-p.open)+.025*sin(t*17)*p.charge;
    g.save();g.translate(hx,hy);g.rotate(jawAngle);g.translate(-hx,-hy);
    g.imageSmoothingQuality="medium";
    g.drawImage(jaw,rig.x,rig.y,spec.w-rig.x,spec.h-rig.y);g.restore();
    g.imageSmoothingQuality="medium";
    g.drawImage(skull,0,0,spec.w,spec.h);
    gildedEyes(g,art,spec.eyes,t,p);
    feelers(g,p,t,false);
    // The throat is the same transformed socket used by the targeting solver.
    const [mx,my]=spec.throat;
    glow(g,art.gold,mx,my,149,106,p.charge*.48);
    glow(g,art.ivory,mx,my,96,61,p.charge*.59);
    g.restore();
}
