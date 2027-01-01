import { PI, sin, cos, mix, ease, win, pulse, clamp, surface, tint, dot, ellipse, rng } from "./brush.js";

// A long-bone surface has two attachment points (0,0) and (100,0). Each joint is
// projected independently. The far side has a cool reflected edge and less contrast.
const PAD_X=52,PAD_Y=99,TEX_W=218,TEX_H=216;
function piece(draw) {
    return surface(TEX_W*2,TEX_H*2,g=>{
        g.scale(2,2);g.translate(PAD_X,PAD_Y);
        g.lineJoin="round";g.lineCap="round";
        draw(g);
    });
}
function carve(g,d,fill,edge,weight=1) {
    const p=new Path2D(d);
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(edge){g.lineWidth=weight;g.strokeStyle=edge;g.stroke(p)}
    return p;
}
function castLimb(tiles,part) {
    return piece(g=>{
        const big=part===0, thin=part===2;
        const body=big?
            "M-17 -3 Q-18 -25 4 -28 C30 -33 45 -19 65 -17 Q95 -11 102 -14 C119 -12 118 8 105 14 Q75 13 48 22 C30 30 6 25 -9 19 Q-21 12 -17 -3Z":
        thin?
            "M-12 2 Q-11 -15 7 -15 Q29 -15 47 -12 Q79 -8 96 -11 C115 -15 116 9 103 11 L55 12 Q24 18 4 14 Q-12 12 -12 2Z":
            "M-13 -3 Q-12 -14 5 -17 Q24 -25 47 -18 Q80 -9 99 -11 C116 -11 115 7 105 12 C71 8 52 17 32 18 Q14 21 -5 13 Q-14 8 -13 -3Z";
        const r=big?28:thin?14:19;
        const coat=tint(g,45,-r,49,r,["#151518","#675640","#8d8b79","#494f54","#1e272d","#0b1016","#41464b","#8e9fa0"]);
        const outline=carve(g,body,coat,"#090d13",3.15);
        g.save();g.clip(outline);
        const random=rng(7793+part);
        // Overlapping dark plates. Smaller rows wrap over the crest of the joint.
        const cols=big?7:5;
        for(let i=7;i>=-1;i--){
            const u=(i+1)/8;
            const radius=r*(big?1.06-.61*u:1.09-.53*u);
            for(let j=0;j<cols;j++){
                const q=(j+.5)/cols*2-1;
                const x=i*16+(j%2?6:-2)+random()*3,y=q*radius;
                const light=clamp(.08+.69*Math.max(0,1-(q+.34)**2*2)+.14*random()-.12*u,0,1);
                const idx=j===0&&i<4?26+Math.round(light*7):Math.round(24*light);
                const h=radius/cols*3.02;
                g.drawImage(tiles,(idx%6)*96,Math.floor(idx/6)*64,96,64,x-11,y-h*.5,27,h);
            }
        }
        g.fillStyle=tint(g,10,-r,42,r,["#100f1422","#d6c6911c","#11182100","#04101b69","#90b1bc23"]);
        g.fillRect(-25,-35,150,70);
        for(let j=0;j<4;j++) {
            const y=r*(.61+.09*j);
            carve(g,"M-10 "+y+" Q26 "+(y*1.35)+" 60 "+(y*.67)+" T111 "+(y*.49),null,j%2?"#fff6cd5e":"#0e1719c4",1.11);
        }
        g.restore();
        const gold=tint(g,-6,-r,88,0,["#46382a","#dec28a","#8b703b","#e7cd8f","#69532f"]);
        const ribbon=big?"M-13 -12 Q-5 -34 21 -28 C53 -20 62 -10 99 -14 Q65 -11 47 -14 C25 -18 12 -29 -13 -12Z":
           thin?"M-7 -9 Q7 -18 29 -14 L88 -9 Q42 -8 16 -12 Q2 -13 -7 -9Z":
           "M-10 -9 Q9 -22 34 -21 Q63 -15 91 -11 Q64 -9 33 -17 Q12 -19 -10 -9Z";
        carve(g,ribbon,gold,"#ffebb461",.74);
        carve(g,big?"M-10 17 Q18 32 43 23 Q77 12 101 14":thin?"M0 13 Q23 17 50 12 L100 10":"M-3 14 Q23 23 50 15 Q80 10 102 12",null,"#f0f2d9dc",2.23);
        if(!thin) {
            const v=big?0:6;
            g.save();g.translate(0,v);
            const wedge=tint(g,0,-31,3,-3,["#ecd69a","#806641","#485054","#14191c","#243039"]);
            carve(g,"M-14 -4 Q-10 -30 17 -30 Q33 -30 51 -19 C29 -22 28 -9 5 -5 Q-6 -4 -14 -4Z",wedge,"#161a20",1.4);
            carve(g,"M-11 -12 Q6 -36 34 -26 Q20 -27 -11 -12Z",gold);
            for(let i=0;i<5;i++){
                g.save();g.translate(-9+i*7,-9-i*1.87);g.rotate(.08*i);
                carve(g,"M0 0 Q6 -10 20 -6 Q11 -6 6 1 L-1 4Z",i%2?"#3e4648":"#303439","#1a2126",1.1);
                carve(g,"M0 1 Q8 -9 19 -6 Q10 -5 0 1Z",i%3?"#c4b482":"#eae0cf");
                g.restore();
            }
            g.restore();
        }
    });
}
function palmPlate() {
    return piece(g=>{
        const body=tint(g,55,-37,37,33,["#ebcf8a","#50493d","#74777a","#373f45","#121920","#676c70","#a3b3b1"]);
        const p=carve(g,"M-19 -13 Q-7 -30 21 -24 C56 -20 68 -40 86 -38 Q114 -34 106 -12 L109 21 Q105 43 80 39 L31 30 Q-11 27 -19 8Z",body,"#090d12",4);
        g.save();g.clip(p);
        for(let i=0;i<4;i++){
            g.save();g.translate(10,i*18-29);g.rotate((i-1.5)*.12);
            const light=tint(g,0,-12,0,8,["#10181c","#7e7e6e","#454e53","#25272b","#0a0e13"]);
            carve(g,"M-16 1 Q28 -7 54 -10 L102 -9 L99 7 Q53 0 21 6Z",light);
            carve(g,"M0 -1 Q37 -8 80 -10",null,i?"#c4c3ad96":"#e9ce92",2.3);
            for(let j=0;j<4;j++) {
                const x=9+14*j;
                carve(g,"M"+x+" -5 q9 4 5 13",null,"#1d2527a8",1.4);
            }
            g.restore();
        }
        g.restore();
        carve(g,"M1 -23 C34 -25 58 -32 75 -37",null,"#e8c984",3);
        carve(g,"M11 26 Q51 38 86 38",null,"#c2ceca",2);
    });
}
function knucklePlate() {
    return piece(g=>{
        const base=tint(g,30,-23,36,23,["#c8b083","#5b5345","#787d79","#353c43","#121822","#212830","#839292"]);
        carve(g,"M-17 0 Q-17 -24 8 -24 Q24 -24 39 -20 L69 -18 C83 -20 96 -27 110 -16 Q120 -6 116 8 C112 25 91 25 71 20 L25 20 Q-16 28 -17 0Z",base,"#0d1117",5);
        for(let i=0;i<4;i++){
            g.save();g.translate(5+i*23,1.5*cos(i*2.41));
            carve(g,"M-8 -12 Q3 -23 19 -14 L22 1 Q6 8 -5 1Z",tint(g,4,-19,3,5,["#dbc187","#6a6857","#3d454b","#212629"]),"#0d161c",1.75);
            carve(g,"M3 9 Q9 13 8 19",null,"#a6b3ab99",1.8);
            g.restore();
        }
        carve(g,"M-7 17 Q9 24 28 20 L77 19 Q98 27 111 15",null,"#e8efdbc9",3.7);
        carve(g,"M-10 -13 Q-2 -25 20 -22 Q45 -14 58 -17",null,"#f1e3ba",3.49);
    });
}
function hornPlate() {
    return piece(g=>{
        // Hooked keratin: thick dark root, warm ridge and cold, needle-fine inside edge.
        const shell=tint(g,21,-21,47,67,["#908873","#544833","#292a29","#1a2026","#070c13","#1b2429","#bca372"]);
        carve(g,"M-13 -9 C28 -43 83 -8 80 43 Q79 74 61 98 Q67 54 42 34 Q22 17 -6 19 Q-18 11 -13 -9Z",shell,"#080e14",3);
        const rim=tint(g,3,-12,70,91,["#997b4e","#ffe3ab","#b07d34","#dba351","#fff8c7"]);
        carve(g,"M-8 -11 C34 -43 86 -2 79 53 Q75 75 61 98 Q79 54 71 29 C62 -3 26 -18 -8 -11Z",rim);
        carve(g,"M0 3 Q60 -19 70 54 Q55 0 0 3Z","#676960");
        carve(g,"M6 17 C41 18 68 40 63 90",null,"#dfece1",3.35);
        carve(g,"M-12 -9 Q2 -17 13 -17 Q0 0 7 19 L-6 20 Q-19 8 -12 -9Z",tint(g,1,-16,4,21,["#f6d28a","#977644","#312c2a","#9ca7a2"]),"#221814",1.8);
    });
}
function shoulderTuft() {
    return piece(g=>{
        const ash=tint(g,-14,11,112,-12,["#2b3030","#827861","#a79d79","#c4b994","#f5efd2"]);
        const edge=tint(g,-25,-8,90,-20,["#242f3455","#817966","#f4dc96","#fff5cd"]);
        for(let i=0;i<7;i++){
            g.save();g.rotate((i-2.7)*.128);
            g.translate(-8+i*5,i*3.01-14);
            g.scale(.71+.26*sin(1.42*i),.75+.27*cos(1.33*i));
            carve(g,"M-12 18 Q-18 -5 -1 -12 C28 -22 50 4 98 -18 Q72 10 41 9 C8 7 26 17 -12 18Z",
                tint(g,-2,-17,13,19,["#d3ccac","#495356","#2c353d","#161a22","#998660"]),"#0e1619ab",1.5);
            carve(g,"M-14 8 C-3 -31 36 9 98 -18 C52 10 -2 -12 -14 8Z",edge);
            carve(g,"M-11 16 C5 -4 34 13 65 4 C25 18 18 6 -11 16Z",ash);
            g.restore();
        }
    });
}
function wristMane() {
    return piece(g=>{
        const base=tint(g,-12,0,144,-38,["#15212b","#394248","#938769","#f5e1a8","#c48b39"]);
        const gloss=tint(g,5,16,112,-29,["#463522","#ecc989","#fff7cb","#80623a","#f6efdc"]);
        for(let i=0;i<6;i++){
            g.save();g.rotate((i-2.9)*.103);g.scale(.71+.47*sin(.6*i+.3),.64+.23*cos(i*1.52));
            carve(g,"M-13 6 C13 -40 73 9 132 -47 Q101 0 57 4 C20 9 26 17 -13 6Z",base);
            carve(g,"M-8 3 C25 -25 83 4 132 -47 Q105 -9 51 -4 Q16 -6 -8 3Z",gloss);
            g.restore();
        }
    });
}
function distant(source) {
    return surface(source.width,source.height,g=>{
        g.drawImage(source,0,0);
        g.globalCompositeOperation="source-atop";
        g.fillStyle="rgba(9,23,33,.265)";
        g.fillRect(0,0,source.width,source.height);
    });
}
export function talonAtlas(plates) {
    const near={upper:castLimb(plates,0),lower:castLimb(plates,1),ankle:castLimb(plates,2),
        palm:palmPlate(),joint:knucklePlate(),claw:hornPlate(),fringe:wristMane(),tuft:shoulderTuft()};
    return [near,Object.fromEntries(Object.entries(near).map(([k,img])=>[k,distant(img)]))];
}

// In the camera plane +x follows the tail, +y is down. A joint's third
// coordinate is depth towards the viewer. Distances are measured in head units.
function link(a,length,angle,depth) {
    const planar=length*cos(depth);
    return {x:a.x+planar*cos(angle),y:a.y+planar*sin(angle),z:a.z+length*sin(depth)};
}
function projectSegment(g,image,a,b,thickness,handedness=1) {
    const dx=b.x-a.x,dy=b.y-a.y;
    const len=Math.hypot(dx,dy);
    if(len<.00001)return;
    const width=thickness*handedness/len;
    g.save();
    g.transform(dx*.01,dy*.01,-dy*width*.01,dx*width*.01,a.x,a.y);
    g.drawImage(image,-PAD_X,-PAD_Y,TEX_W,TEX_H);
    g.restore();
}
// Scale about the wrist, keeping the arm's reach and the spread of the toes.
const CLAW_LENGTH=.77, CLAW_WIDTH=.66;
function talonSet(wrist,angle,size,spread,swing,mirror) {
    const reach=size*CLAW_LENGTH;
    const base=link(wrist,.097*reach,angle,.085);
    const knuckles=[];
    const fan=[-.536,-.049,.494];
    for(let i=0;i<4;i++) {
        const thumb=i===3;
        const proportion=[.843,.985,.857,.626][i];
        const len=reach*proportion, width=size*proportion*CLAW_WIDTH;
        // Three different rays and a small reversed dewclaw on the inside.
        const root=thumb?link(wrist,.031*reach,angle+mirror*1.265,-.21):
            link(base,.026*reach*(i-1),angle+mirror*PI*.5,.08);
        const opening=thumb?1.989+.31*spread:fan[i]*mix(.37,1,spread)+.16*(1-spread);
        const first=angle+mirror*(opening+swing*.049*sin(i+1.28));
        const second=first+mirror*(thumb?-.403:(.131+.174*(1-spread)+.051*i));
        const joint=link(root,len*.09,first,.13*(i-1));
        const end=link(joint,len*.069,second,.22-.105*i);
        const direction=second+mirror*(thumb?-.262:.075+.104*(1-spread));
        const tip=link(end,len*.091,direction,.088);
        knuckles.push({root,joint,end,tip,len,width,twist:mirror*(thumb?-1:1)});
    }
    return {base,knuckles};
}
export function handModel(rows,p,t,rear,far) {
    const f=far?1:0;
    const index=rear?(far?121:128):(far?31:39);
    const root=rows[index],a=rows[index-16],b=rows[index+16];
    const local=Math.atan2(b.y-a.y,a.x-b.x);
    // Roll into the selected firing plane before reaching. Never steer the arms
    // with the instantaneous screen edge as the body crosses it.
    const rising=p.dir>0;
    const steep=p.dive?0:rising?1:ease(p.hoverY,.452,.58);
    const side=far?-1:1;
    const lag=(far?.083:0)+(rear?.144:0);
    const clock=t-lag;
    const spread=win(clock,.649,1.257,2.033,2.64);
    const reach=win(clock,.581,1.227,1.93,2.638);
    const bank=win(t,.49,1.07,2.203,2.968);
    const low=bank*steep;
    const roll=rear?mix(.46,.877,steep):1.065*steep;
    const axis=mix(p.dive?.166:.388,local,.243)+(p.dive?0:bank*roll);
    const lunge=pulse(clock-2.026,.148);
    const swing=sin(4.32*clock+(rear?2.27:0)+f*2.31);
    const sway=cos(4.32*clock+f*2.24);
    const scale=(rear?.864:1+.093*steep)*(far?.884:1)*(1-.06*root.u);
    const hipRadius=root.rad*(far?.41:.326);
    const anchor={x:-root.x-hipRadius*sin(local),y:root.y+hipRadius*cos(local),z:side*.085};
    let first,second,wrist,palmAngle,mirror=-1;
    let baseAngle=PI+axis;
    if(rear) {
        const knee=1.078+.535*(1-reach)+.116*swing-.252*f;
        const hock=2.642+.457*(1-reach)-.129*sway-.28*f;
        first=link(anchor,.265*scale,baseAngle-knee,side*(.57-.27*reach));
        second=link(first,.231*scale,baseAngle-hock,side*(.485+.126*sway));
        wrist=link(second,.143*scale,baseAngle-(1.377+1.217*(1-reach)+.137*swing-.156*f),side*.243);
        palmAngle=baseAngle-(1.029+1.685*(1-reach)+.116*sway-.12*f);
    }else if(p.front&&far){
        // The far forearm passes behind the ruff in a head-on dive.
        first=link(anchor,.283*scale,2.684-.119*reach+.12*swing,-.448);
        second=link(first,.25*scale,3.25-.077*reach+.084*sway,-.415);
        wrist=second;
        palmAngle=2.912-.116*reach+.129*swing;
    }else if(rising&&far){
        // In a steep ascent the opposite limb projects to the other side of the chest.
        first=link(anchor,.286*scale,.03-.878*reach+.109*swing,-.237);
        second=link(first,.27*scale,-.84-.48*reach+.118*sway,-.292);
        wrist=second;
        palmAngle=.11-.91*reach+.114*swing;
        mirror=1;
    }else {
        const blend=reach+.105*lunge;
        const humerus=far?mix(2.128,1.191,blend):mix(2.927,2.188,blend);
        const forearm=far?mix(1.136,.865,blend):mix(1.171,1.027,blend);
        first=link(anchor,.283*scale,baseAngle-humerus-.132*swing+.123*low,
            side*(.686-.226*reach+.056*sway));
        second=link(first,.25*scale,baseAngle-forearm-.111*sway,
            side*(.71-.498*reach-.081*swing));
        wrist=second;
        palmAngle=baseAngle-mix(far?1.855:2.213,far?1.156:.815,spread)-.092*swing-.065*lunge;
    }
    const foot=talonSet(wrist,palmAngle,scale*(rear?.93:1),.192+.808*spread,swing,mirror);
    const fringe=link(first,(rear?.139:.184)*scale,local-.183+.128*sway,.06);
    const tuft=link(anchor,(rear?.136:.168)*scale,local-.174+.148*sway,.11);
    return {rear,far,anchor,first,second,wrist,scale,mirror,fringe,tuft,...foot};
}
function drawFoot(g,kit,m) {
    const drawDigit=i=>{
        const {root,joint,end,tip,width,twist}=m.knuckles[i];
        projectSegment(g,kit.joint,root,joint,.094*width,twist);
        projectSegment(g,kit.joint,joint,end,.079*width,twist);
        projectSegment(g,kit.claw,end,tip,.094*width,twist);
    };
    drawDigit(3);drawDigit(0);
    projectSegment(g,kit.palm,m.wrist,m.base,.139*m.scale*CLAW_WIDTH,m.mirror);
    drawDigit(1);drawDigit(2);
}
function drawLeg(g,art,m,lite) {
    const kit=art.limbs[m.far?1:0];
    const {anchor,first,second,wrist,scale,rear,far,mirror}=m;
    g.save();
    if(far)g.globalAlpha*=.923;
    if(!far) {
        const shadow=g.createRadialGradient(anchor.x,anchor.y,0,anchor.x,anchor.y,.138*scale);
        shadow.addColorStop(0,"#03090bef");shadow.addColorStop(.45,"#03090bb3");shadow.addColorStop(1,"#03090b00");
        dot(g,anchor.x,anchor.y,.143*scale,shadow);
    }
    projectSegment(g,kit.fringe,first,m.fringe,.149*scale);
    projectSegment(g,kit.upper,anchor,first,scale*(rear?.314:.285),mirror);
    projectSegment(g,kit.lower,first,second,.231*scale,mirror);
    if(rear)projectSegment(g,kit.ankle,second,wrist,.191*scale,mirror);
    if(!far||!lite)projectSegment(g,kit.tuft,anchor,m.tuft,(rear?.114:.123)*scale);
    // Keep the fine, curved silhouette smooth as the wrist turns.
    g.imageSmoothingQuality="medium";
    drawFoot(g,kit,m);
    g.restore();
}
export function dragonLimbs(g,art,rows,p,t,far,lite) {
    if(!art.limbs)return;
    g.save();g.scale(-1,1);
    for(const rear of [true,false]){
        const m=handModel(rows,p,t,rear,far),u=p.size;
        const x=p.neckX+m.anchor.x*u,y=p.neckY+m.anchor.y*u;
        const pad=1.146*m.scale*u;
        if(x+pad<0||x-pad>p.width||y+pad<0||y-pad>p.height)continue;
        drawLeg(g,art,m,lite);
    }
    g.restore();
}

