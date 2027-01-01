import { PI, TAU, cos, sin, sat, clamp, mix, phase, ease, out, pulse, win, tint, ellipse, path, blade, trail, stamp, glow, spark } from "./brush.js";

function ripple(g,art,u,r,flatten,bright,theta=0) {
    if(u<=0||u>=1)return;
    g.save();g.rotate(theta);g.scale(1,flatten);
    g.globalAlpha*=Math.min(1,u*10)*(1-u)**.77;
    const radius=r*(1-(1-u)**2.49);
    const color=tint(g,-r*.86,0,r*.94,0,bright ?
        ["#695022","#ffe277","#ffffd2","#bc8e43","#fff687"] :
        ["#095d59","#81fff5","#f4ffff","#26b2a8","#acfff5"]);
    for(let k=0;k<9;k++) {
        const [f,q,v,w,j,s]=art.dice[k+228];
        const start=k===0?0:f*TAU+u*.72;
        const len=k===0?TAU:.29+q*2.75;
        const rr=radius*(k===0?1:.68+v*.46);
        trail(g,b=>{
            const a=start+len*b, d=rr*(1+sin(5*a+s*TAU)*.023+sin(13*a+u*4)*.008);
            return [cos(a)*d,sin(a)*d];
        },k?Math.ceil(13+len*15):112,b=>(k===0?1.29:(.88+6.45*w)*sin(PI*b))*(1-u*.8),color);
    }
    g.restore();
}

function shard(g,x,y,angle,length,width,kind,intensity=1) {
    if(length<.5||width<.15||intensity<.002)return;
    g.save();g.translate(x,y);g.rotate(angle);
    g.globalAlpha*=sat(intensity);
    const palette=kind===0?["#012d35","#20ab9e","#c5fff4","#f6ffff"] :
        kind===1?["#7a4716","#e2a63f","#ffe591","#fffce3"] :
        ["#020b0c","#102122","#34413c","#b8a36a"];
    const x0=-length*.38,x1=length*.62,m=width*.64;
    path(g,[[x0,0],[-length*.15,-m],[x1,0],[-.03*length,width*.54]],palette[0]);
    path(g,[[x0,0],[-length*.15,-m],[x1,0]],palette[1]);
    path(g,[[x0,0],[x1,0],[-.08*length,m*.58]],palette[2]);
    path(g,[[x0,0],[x1,0],[-.09*length,-m*.18]],palette[3]);
    g.restore();
}

export function focus(g,art,t,b,lite) {
    const reveal=win(t,.918,1.115,2.17,2.73)*.84;
    if(!reveal)return;
    const x=b.x,y=b.y;
    const force=win(t,1.147,1.25,2.14,2.381);
    const q=out(t,.918,1.201);
    const r=clamp(Math.max(b.w*.83, b.h*.59),91,142);
    g.save();g.globalAlpha*=reveal;
    g.translate(x,y);
    // Wash at the target's feet, kept below the actual contact point.
    g.translate(0,Math.min(b.h*.27,42));g.rotate(.055*sin(t*3.6));
    stamp(g,art.blot,0,0,r*(2.17+force),r*(.64+force*.52),-.08,.68*reveal);
    stamp(g,art.stain,-10,-4,r*(2.13+force),r*(.76+force*.34),.12,.46*reveal);
    const gi=tint(g,-r,-9,r,15,["#a47623","#fffde1","#b26b1b","#fceba9","#fff7d7"]);
    for(let i=0;i<(lite?7:13);i++) {
        const [a,c,d,e,u,v]=art.dice[201+i];
        const spin=t*(i%2?3.06:-2.36)+a*TAU;
        const rad=r*(.92+.34*d+force*.18)*q;
        trail(g,z=>{
            const th=spin+z*(1.4+c*2.9)*q;
            return [rad*cos(th),.235*rad*sin(th)+8*cos(z*3+v+t*2)];
        },lite?25:39,z=>sin(z*PI)*(.43+u**2*1.79), i%4===0?"#8dffe1":gi);
    }
    for(let i=0;i<4;i+=lite?2:1)ripple(g,art,phase(t,1.183+i*.243,1.84+i*.243),r*1.89,.32,i%2===1,.08*cos(i));
    if(force>0) {
        glow(g,art.aqua,0,-20,213,68,force*.56);
        for(let i=0;i<(lite?9:16);i++){
            const [v,s,n,d,w,b,c]=art.dice[282+i],u=((t-1.18)*2.9+s)%1;
            const angle=-.144-PI*(.15+v*.606);
            const dx=(n-.5)*1.91*r, dy=(b-.5)*.42*r;
            const h=(27+55*w)*sin(PI*u)**2*force;
            shard(g,dx+.42*h*cos(angle),dy+.42*h*sin(angle),angle,h,8+h*.23,d<.7?0:2, .86*force);
        }
    }
    g.restore();
}

function gather(g,art,t,amp,lite) {
    if(amp<=0)return;
    const size=amp*(.85+.15*cos(25*t));
    g.save();
    glow(g,art.gold,0,0,137,100,.61*amp);
    glow(g,art.aqua,-10,3,56,63,.32*amp);
    for(let i=0;i<(lite?9:19);i++) {
        const [a,b,k,m,u,v]=art.dice[i+47];
        const z=(t*2.67+b)%1;
        const theta=a*TAU+z*1.7;
        const r=(1-z)**2*(61+68*u)+9;
        const x=cos(theta)*r,y=sin(theta)*r;
        g.save();g.globalAlpha*=amp*sin(z*PI);
        const c=m>.75?"#78fff2":"#ffedab";
        trail(g,[1,0,13,2,x*.83-24*sin(theta),y*.76+17*cos(theta),x,y],15,
            f=>sin(f*PI)*(1+2*k),c);
        ellipse(g,x,y,3+3*u,.85+k,theta,c);
        g.restore();
    }
    glow(g,art.ivory,1,0,54*size,39*size,.99*amp);
    glow(g,art.gold,4,0,91*size,56*size,.82*amp);
    spark(g,art,5,0,151*size,.02,amp*.86);
    g.restore();
}

// Warp the caustic field in one continuous pass. The energy runs along the centreline,
// with its cross-section measured at each pixel rather than in straight-edged panels.
function stream(g,art,line,widths,phase,teal,opacity,rate=1) {
    if(!art.river || opacity<.002)return;
    const {buffer,ctx,dst,n,h,src,out}=art.river;
    const count=line.length-1, start=line[0][0], span=line[count][0]-start;
    if(span<1)return;
    let half=0;
    for(let i=0;i<=count;i++)half=Math.max(half,Math.abs(line[i][1])+widths[i]);
    half=Math.ceil(half)+1;
    const W=Math.min(buffer.width,Math.ceil(span*1.14)),H=Math.min(buffer.height,2*half);
    const phaseX=((phase%1+1)%1)*n;
    const inc=span*rate/W, sx=(teal?n*h:0);
    const sy=H/(2*half),pitch=buffer.width;
    out.fill(0,0,pitch*H);
    for(let x=0;x<W;x++){
        const u=(x+.5)*count/W;
        const j=Math.floor(u),q=u-j;
        const middle=mix(line[j][1],line[j+1][1],q);
        const r=mix(widths[j],widths[j+1],q);
        if(r<.26)continue;
        const first=(half+middle-r)*sy;
        const last=(half+middle+r)*sy;
        const y0=Math.max(0,Math.ceil(first-.5)),yn=Math.min(H,Math.ceil(last-.5));
        const col=sx+Math.floor((phaseX+inc*x)%n);
        const step=h/(last-first);
        let v=(y0+.5-first)*step, dstPos=y0*pitch+x;
        for(let y=y0;y<yn;y++) {
            out[dstPos]=src[col+Math.floor(v)*n];
            dstPos+=pitch;v+=step;
        }
    }
    ctx.putImageData(dst,0,0,0,0,W,H);
    g.save();
    g.globalAlpha*=sat(opacity);
    g.drawImage(buffer,0,0,W,H,start,-half,span,half*2);
    g.restore();
}

export function jet(g,art,t,b,p,lite) {
    if(t<.889||t>2.269)return;
    const [x,y]=p.mouth;
    const L=Math.hypot(b.x-x,b.y-y);
    const power=win(t,1.052,1.169,2.121,2.20), charge=win(t,.889,1.111,2.066,2.192);
    const swell=pulse(t-1.25,.052)+.63*pulse(t-1.57,.048)+.54*pulse(t-1.77,.066)+1.69*pulse(t-2.082,.074);
    const pressure=1-.37*pulse(t-1.935,.071);
    const r0=clamp(17.5+L*.030,20,39)*clamp(p.size/385,.72,1.18);
    const r=r0*(.84+.091*sin(39*t)+swell*.54)*pressure;
    const front=phase(t,1.102,1.229), back=out(t,2.108,2.227);
    const scroll=t*18.5;
    g.save();g.translate(x,y);g.rotate(p.aim);
    gather(g,art,t,charge,lite);
    if(front<=back||power<=0) {g.restore();return;}
    g.globalAlpha*=power;
    const sections=lite?44:68, core=[], ws=[], ramp=[], fringe=[];
    // Lift the breath clear of the mane for seats to the right. It always starts at the
    // same mouth and finishes at the selected avatar, with zero deflection at both ends.
    const bow=u=>p.bend*L*u*(1-u)**2/(1+2.8*u);
    const jetWave=u=>bow(u)+sin(PI*u)*(r*.235*sin(u*9.3-scroll)+r*.1*sin(u*14+t*18)+4*cos(u*4.2+t*8.45));
    // The throat constricts before the particles accelerate and spread near the ground.
    const flow=u=>ease(u,back,Math.min(front,back+.092))*(1-.7*ease(u,front-.038,front));
    for(let i=0;i<=sections;i++) {
        const u=mix(back,front,i/sections), yi=jetWave(u);
        core.push([u*L,yi]);
        const noise=.081*sin(41*u-46*t)+.046*sin(77*u-71*t)+.023*cos(123*u-118*t);
        const wave=(.71+.31*u+.133*cos(14*u-scroll*1.28)+noise)*(.74+.26*power);
        const amp=(.17+.83*flow(u))*(.79+.26*u);
        const radius=r*wave*amp;
        ws.push(radius);ramp.push(u);
        fringe.push(r*(1.02+.86*u+.23*sin(u*10-scroll*1.31))*amp);
    }
    const col=tint(g,0,0,L,0,["#ffedac","#e6a636","#fff8c9","#c98b24","#ffe378","#fffae8"]);
    const cyan=tint(g,0,0,L,0,["#338882","#96ffe5","#178880","#defff8","#50e0c9","#f3ffdf"]);
    glow(g,art.gold,(front+back)*L*.5,bow((front+back)*.5),(front-back)*L*.88,r*4.71,(.59+.09*swell)/(1+Math.abs(p.bend)));
    for(let j=0;j<6;j++) {
        const u=mix(back,front,(j+.5)/6);
        glow(g,j%4===0?art.aqua:art.gold,L*u,jetWave(u),L*.265,r*(2.2+cos(u*16-t*12)*.32),.39*power);
    }
    // Fresnel rim of the two jade eddies, with thin veins of ink between the highlights.
    const plait=(near)=>{
        for(let j=0;j<(lite?4:7);j++) {
            const [a,b,c,d,e]=art.dice[38+j],z=j/7*TAU;
            const stripe=[],ww=[],rim=[];
            const jade=j===0||j===3;
            for(let i=0;i<=sections;i++) {
                const u=ramp[i], theta=(6.43+j*.27)*u-scroll*(.66+.17*a)+z+.21*sin(13*u-16*t+c*7);
                const facing=cos(theta),shape=ease((near?facing:-facing),-.28,.67);
                const k=(.71+.61*u)*(.43+.57*sin(u*PI))*flow(u);
                const turbulence=.077*sin(33*u-scroll*1.67+j)+.046*cos(59*u-scroll*3.41+8*c);
                const sy=core[i][1]+r*(.79+.59*b+turbulence)*sin(theta)*k;
                const sw=r*(jade?.23:.087)*shape*k*(.76+.39*cos(26*u-scroll*1.58+j)+turbulence);
                stripe.push([u*L,sy]);ww.push(sw);
                rim.push([u*L,sy-(j%2?1:-1)*sw*(.69+.13*sin(21*u+z))]);
            }
            g.save();
            g.globalAlpha*=near?.9:.64;
            blade(g,stripe,ww,jade?cyan:j===5?"#58401f":col);
            if(near && jade) {
                stream(g,art,stripe,ww.map(w=>w*3.25),-1.65*t+d,true,.92,.94);
                blade(g,rim,ww.map(w=>w*.145),"#e3fff5");
            } else blade(g,rim,ww.map(w=>w*.24),"#ffef9a");
            g.restore();
        }
    };
    plait(false);
    stream(g,art,core,fringe,-t*1.93,false,.64,.92);
    blade(g,core,ws.map(w=>w*.87),col);
    stream(g,art,core,ws.map(w=>w*1.97),-t*2.34,false,.99,1.32);
    g.save();g.globalCompositeOperation = "lighter";
    blade(g,core,ws.map((w,i)=>w*(.292+.102*sin(ramp[i]*20-scroll))),"#fff2a0");
    glow(g,art.ivory,L*(front+back)*.5,bow((front+back)*.5),L*(front-back)*.71,r*1.48,.37*power/(1+Math.abs(p.bend)));
    g.restore();
    plait(true);
    // Filaments tear off the body of the jet. Their phase is tied to the travelling wave.
    for(let j=0;j<(lite?5:15);j++) {
        const [a,b,c,d,e]=art.dice[j+26];
        const speed=t*(2.13+.61*b);
        const end=(speed*.83+d)%1.54, begin=Math.max(back,end-.15-a*.37);
        const tip=Math.min(end,front);
        if(begin>=tip)continue;
        const initial=(j&1?1:-1)*(.42+.76*c);
        const r0=r*(.74+e*.67);
        trail(g,z=>{
            const u=mix(begin,tip,z);
            const off=r0*initial*(.28+.86*u+sin(PI*z)*.33)*flow(u);
            return [L*u,jetWave(u)+off*(1+.243*sin(15*u-4*speed+a*6))];
        },18,u=>(.22+1.23*b)*sin(u*PI),j%3?"#fff6ca":"#bbfff0");
    }
    const root=1-ease(back,0,.047);
    glow(g,art.gold,3,0,r*1.82,r*1.43,root*.62);
    glow(g,art.ivory,8,0,r*1.44,r*1.16,root*.96);
    for(let i=0;i<(lite?25:56);i++) {
        const [a,d,e,q,z,m,n]=art.dice[88+i];
        const u=(a+t*(2.94+e*1.27))%1;
        if(u>front||u<back)continue;
        const offset=(d-.5)*r*(1.2+3.3*u);
        const size=(8+44*q)*(.44+u)*flow(u);
        const v=jetWave(u)+offset;
        const isInk=i%7===0&&u>.26;
        const angle=.044*sin(t*15+q*27)+offset*.0023;
        g.save();g.globalAlpha*=.26+.69*z;
        const ink=isInk?"#56472baa":i%4===0?"#bcfff1":"#fff8bc";
        g.translate(L*u,v);g.rotate(angle);
        path(g,[[-size,0],[0,-1.04-1.78*n],[size*.18,0],[0,1.1+1.25*m]],ink);
        g.restore();
    }
    if(front<1) {
        spark(g,art,front*L,jetWave(front),117,.08,1);
    }else {
        glow(g,art.gold,L,0,110+50*swell,101+40*swell,.83);
        spark(g,art,L,0,135+49*swell,.04,.77);
    }
    g.restore();
}

// Secondary splashes run in short bursts while the main stream is maintained.
function hissing(g,art,t,p,lite) {
    const force=win(t,1.204,1.263,2.118,2.293);
    if(!force)return;
    const gust=.71+.38*cos((t-1.258)*22);
    g.save();g.globalAlpha*=force;
    stamp(g,art.blot,0,0,201+gust*33,157+gust*41,-.34,.66);
    for(let i=0;i<(lite?35:74);i++) {
        const [a,b,c,d,e,f,h,k]=art.dice[i+291];
        const u=(t*(2.38+e*2.7)+a)%1;
        const angle=i%3===0?p.aim+(b-.5)*2.19:b*TAU;
        const height=(27+c*137)*(.72+gust*.4), flight=height*(1-(1-u)**2);
        const px=flight*cos(angle),py=flight*sin(angle)*.88+18*u*u;
        const s=(1-u)**.6;
        const color=i%4===0?"#0b261e":i%3?"#fff1b0":"#7ae9dc";
        if(i%3===1)shard(g,px,py,angle,(11+49*k)*s,(3+12*f)*s,i%2,s);
        else ellipse(g,px,py,s*(1+10*d),s*(1+4*h),angle,color);
    }
    glow(g,art.aqua,0,10,106,82,.53);
    glow(g,art.ivory,0,0,121+43*gust,109+31*gust,.92);
    spark(g,art,0,0,99+57*gust,1.84,.75);
    g.restore();
}

function plume(g,art,t,scale,aim,flip,lite) {
    if(t<.007||t>.95)return;
    const wet=win(t,.012,.115,.412,.891);
    const v=out(t,.008,.37),w=win(t,0,.075,.371,.782);
    const stain=(395+265*v)*scale;
    // Bright reflected mist gives the dark pigment a very short, light background.
    g.save();
    g.globalAlpha*=w;
    stamp(g,art.ice,0,0,stain*1.5,stain*.99,-.12,.84);
    stamp(g,art.ivory,0,0,stain*.95,stain*.685,-.12,.94);
    for(let i=0;i<(lite?8:15);i++) {
        const [a,k,b,m,c,d]=art.dice[310+i];
        const z=3.683*i;
        const r=(.03+.2*k)*stain,px=r*cos(z),py=r*sin(z)*.86;
        const light=i%4===0?art.ice:i%3?art.ivory:art.aqua;
        const h=stain*(.33+.431*b);
        glow(g,light,px,py,h*.81,h*(.19+.24*c),.48+.19*m,z-.16);
    }
    g.restore();
    if(!art.ink)return;
    g.save();
    g.globalAlpha*=wet;
    // The eruption has separate far and near fans anchored on the same point, each with its
    // own launch time and perspective. Delay and spread differ with the direction of impact.
    const sign=flip?-1:1;
    const offsets=[[.013,-.13,.97,.91,.94],[.037,PI+.21,.74,.52,.82],[.075,.29,.62,.71,.86]];
    for(let j=0;j<(lite?2:3);j++) {
        const [delay,angle,width,high,opaque]=offsets[j];
        const u=phase(t,delay,.88);
        if(!u)continue;
        const expand=out(u,0,.395);
        const sx=scale*(.34+.69*expand)*width;
        const sy=scale*(.38+.77*out(u,0,.30)-.26*u*u)*high;
        const X=814*sx, Y=497*sy;
        g.save();
        g.rotate(angle+.105*sin(aim)*sign+(flip?PI:0)+(j-1)*u*.08);
        if(j===1)g.scale(-1,1);
        g.globalAlpha*=opaque*ease(u,0,.071);
        g.drawImage(art.ink,-X*.498,-Y*.861,X,Y);
        g.restore();
    }
    g.restore();
}

function brokenBrush(g,art,t,scale,lite) {
    // Wet spines push out first. Bristle tips fragment; the base remains pooled on the table.
    const colors=["#071312","#091b19","#010708","#06100e","#104740","#010507","#142f28"];
    const n=lite?15:26;
    for(let i=0;i<n;i++) {
        const [a,b,k,m,s,u,v,w,c,d]=art.dice[119+i];
        const life=phase(t,.015*a,.66+v*.37);
        if(life===0||life>=1)continue;
        const hot=i%12===0, yellow=i%14===0;
        const angle=i*2.39996+.32*b;
        const length=(154+278*k**2+56*hot)*scale;
        const grow=(1-(1-life)**7), start=.025+ease(life,.22,1)*(.49+.52*a);
        const width=scale*(7+27*u**2)*(1-life)**.6;
        const drift=(m-.5)*length*.27;
        const y0=drift*grow;
        const radius=length*grow;
        const color=hot?"#72f1dc":yellow?"#fce599":colors[i%colors.length];
        g.save();g.rotate(angle);
        g.globalAlpha*=(1-ease(life,.43,.97))*(.81+.18*s);
        const arc=(j,randomness)=>{
            const ul=mix(start,1,j);
            return [ul*radius,Math.sin(2.51*ul)*y0+(.3+ul)*randomness];
        };
        let ps=[],ws=[];
        for(let j=0;j<=19;j++) {
            const h=j/19, [noise,y]=art.dice[(13*i+j+29)%481];
            ps.push(arc(h,(noise-.5)*width*(1-h)*.74));
            ws.push(width*(1-h)**1.7*(.45+1.22*y));
        }
        blade(g,ps,ws,color);
        for(let j=0;j<(lite?2:5);j++) {
            const [n1,n2,n3,n4,n5]=art.dice[16+i*5+j];
            const dy=(n1-.5)*width*3.4, ex=radius*(.66+n3*.52);
            trail(g,[start*radius,dy*.13, .22*ex+start*radius*.7,y0+dy,ex*.85,dy*.73+y0*1.18,ex,y0*.57+dy],
                11,f=>(1-f)**1.27*(.62+3.4*n5),j===3?"#b39554":color);
            ellipse(g,ex+radius*.063*n1,y0*.62+dy*1.16,
                (1+10*n4*n4)*(1-life),(.7+3*n2)*(1-life),n1*.21,color);
        }
        g.restore();
    }
}
function eject(g,art,t,scale,lite) {
    for(let i=0;i<(lite?99:200);i++) {
        const [a,b,c,d,e,f,k,u,v,z]=art.dice[73+i];
        const lifetime=.43+d*.635;
        const progress=phase(t,a*.113,lifetime);
        if(progress<=0||progress>=1) continue;
        const angle=b*TAU,fade=(1-progress)**.72;
        const r=scale*(82+457*e**1.39)*(1-(1-progress)**3);
        const px=cos(angle)*r, py=sin(angle)*r*.77+scale*(145*progress*progress-91*progress);
        const shape=k>.7 ? 2 : i%5===0 ? 0 : 1;
        const big=i%12===0;
        const sz=scale*(2+5.5*f+(big?9:0))*fade;
        if(i%4===0||i%7===0)shard(g,px,py,angle+progress*(u-.5)*4,sz*(3+2*v),sz*1.3,shape,fade);
        else ellipse(g,px,py,sz*(.68+progress*.3+z),sz*.52,angle,shape===2?"#02090b":(shape===1?"#ffe694":"#86fff0"));
        if(i%15===0 && shape!==2) spark(g,art,px,py,sz*(5+z),angle+.6,fade,shape===0);
    }
}

export function shock(g,art,t,b,p,lite,H,impact=2.11) {
    if(t<1.18||t>3.32&&t-impact>1.21)return;
    const u=t-impact, scale=clamp(.625+b.h/777,.646,.935);
    g.save();g.translate(b.x,b.y);
    hissing(g,art,t,p,lite);
    const flash=pulse(u,.073), glint=pulse(t-2.042,.11);
    if(glint>.004) {
        glow(g,art.gold,0,0,421,225,glint*.87);
        glow(g,art.ivory,0,0,171,153,glint*.75);
        spark(g,art,0,0,276,-.105,glint);
    }
    if(u<0) { g.restore();return; }
    const pool=win(u,0,.137,.557,1.024);
    if(flash>.01) {
        glow(g,art.ivory,0,0,354,276,.59*flash);
    }
    const size=(121+358*out(u,0,.33))*scale;
    glow(g,art.aqua,0,10,358,215,win(u,0,.09,.167,.52)*.82);
    stamp(g,art.stain,0,7,size*1.14,size*.774,-.15,pool*.93);
    stamp(g,art.blot,0,9,size,size*.57,-.08,pool*.95);
    plume(g,art,u,scale,p.aim,b.y<H*.43,lite);
    ripple(g,art,phase(u,0,.57),558*scale,.49,false,-.097);
    ripple(g,art,phase(u,.049,.767),399*scale,.43,true,.058);
    if(!lite)ripple(g,art,phase(u,.107,.933),351*scale,.34,false,0);
    brokenBrush(g,art,u,scale,lite);
    for(let i=0;i<(lite?11:20);i++) {
        const [a,b,c,d,e,h]=art.dice[387+i], angle=i*2.3999;
        const v=phase(u,.098*a,.50+d*.31);
        const s=(1-ease(v,.12,.78)), radius=scale*(79+out(v,0,.9)*(87+h*214));
        const xx=cos(angle)*radius, yy=sin(angle)*radius*.69;
        const hgt=(28+c**2*93)*s*out(v,0,.142);
        g.save();
        g.translate(xx,yy);
        g.rotate(angle+(e-.5)*.44);
        shard(g,0,0,(b-.5)*1.8,hgt,scale*(5+12*c)*s,i%4===0?1:0,s*.92);
        glow(g,i%4===0?art.gold:art.aqua,0,0,hgt*1.21,hgt*.54,s*.41);
        g.restore();
    }
    eject(g,art,u,scale,lite);
    const blast=pulse(u-.031,.087), last=pulse(u-.284,.108);
    glow(g,art.gold,0,0,380,255,.79*blast+.31*last);
    glow(g,art.ivory,0,0,223,141,blast+.23*last);
    glow(g,art.ice,0,0,374,75,.53*pulse(u-.075,.105));
    spark(g,art,0,0,330,-.095,blast);
    spark(g,art,0,0,296,1.415,blast*.93);
    spark(g,art,0,0,96,.04,last*.81);
    g.restore();
}
