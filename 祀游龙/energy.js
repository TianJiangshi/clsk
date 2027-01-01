import { PI, TAU, sin, cos, surface, blade, glow } from "./brush.js";

// Hold on to the working surfaces between frames. The dragon is isolated
// from the table, the aim marker and the breath before sampling its silhouette.
function plate(store,name,w,h) {
    const g=store[name]??=surface(w,h).getContext("2d");
    if(g.canvas.width!==w||g.canvas.height!==h) {
        g.canvas.width=w;g.canvas.height=h;
    }
    return g;
}
export function beginDragon(g,art) {
    const {width:w,height:h}=g.canvas;
    // Overscan the silhouette: the edge of the viewport is not a dragon edge.
    const view=g.getTransform(), pad=Math.ceil(15*view.a);
    const sheet=plate(art.energy??={},"sheet",w+2*pad,h+2*pad);
    sheet.resetTransform();sheet.clearRect(0,0,w+2*pad,h+2*pad);
    sheet.setTransform(view.a,0,0,view.d,view.e+pad,view.f+pad);
    sheet.lineCap=sheet.lineJoin="round";
    return sheet;
}

// Project moving seams of light onto the SAME vertebrae that carry the scales.
// Increasing time always moves a highlight toward s=0, even in a reversed view.
// The base layer below is independent of the charging and departure clocks.
export function currents(g,art,rows,t,lite) {
    g.save();
    g.globalCompositeOperation="lighter";
    const count=lite?4:7,n=rows.length;
    for(let k=0;k<count;k++){
        const [a,b,c,d,e]=art.dice[410+k], ps=[],ws=[];
        const edge=k<2, side=k%2?1:-1;
        const shift=(t-.55)*(.91+.43*a)+b*TAU;
        for(let i=0;i<n;i+=lite?4:2){
            const v=rows[i],s=v.s,beat=shift+s;
            const wave=sin(s*6.2+shift*4.88+d*TAU);
            const x=edge?side*(.931+.044*wave):
                sin(s*(1.33+1.4*c)+k*1.47+.21*sin(t*3.57+e*8)+.218*wave);
            const y=Math.sqrt(Math.max(0,1-x*x));
            ps.push(v.pos(x,y));
            const surge=(.5+.5*cos(beat*5.04))**4;
            const curl=(.5+.5*cos(beat*12.09+.47*wave+e*3))**3;
            const light=edge?.013+.023*surge+.014*curl:(.002+.036*surge+.014*curl)*(.26+.74*y);
            ws.push(light*v.rad*(.72+.28*sin(Math.min(1,s*3)*PI*.5)));
        }
        g.globalAlpha=edge?.215:.14;
        blade(g,ps,ws.map(v=>v*4.8),"#ffa93d");
        g.globalAlpha=edge?.70:.59;
        blade(g,ps,ws,"#fff2b1");
    }
    for(let i=7;i<209;i+=lite?16:8) {
        const v=rows[i];
        if(!v.inView)continue;
        const flow=(.5+.5*cos((v.s+1.54*t)*4.63-.74))**4;
        const [x,y]=v.pos(.21+.51*sin(4.17*v.s+t*3),.73);
        glow(g,art.gold,x,y,v.rad*2.25,v.rad*1.39,.19*flow,Math.atan2(v.dy,v.dx));
    }
    g.restore();
}

function softened(dst,source,radius) {
    const w=dst.canvas.width,h=dst.canvas.height;
    dst.save();
    dst.clearRect(0,0,w,h);
    if("filter" in dst) {
        dst.filter="blur("+radius+"px)";
        dst.drawImage(source,0,0,w,h);
    }else {
        dst.globalCompositeOperation="lighter";
        dst.globalAlpha=.2;
        for(let i=0;i<5;i++){
            const a=i*TAU/5;
            dst.drawImage(source,radius*cos(a),radius*sin(a),w,h);
        }
    }
    dst.restore();
}

export function finishDragon(g,art,p,t,lite) {
    const store=art.energy, sheet=store.sheet, c=sheet.canvas;
    const w=c.width,h=c.height;
    const pad=(w-g.canvas.width)*.5, scale=g.getTransform().a, px=p.size*scale;
    const ratio=Math.min(.85,(lite?.389:.606)/scale);
    const mw=Math.max(1,Math.round(w*ratio)),mh=Math.max(1,Math.round(h*ratio));
    // Keep the coat itself at native resolution. The filtered copies are
    // only for reflected light, so fine tips still carry gold between samples.
    sheet.save();
    sheet.resetTransform();
    sheet.globalCompositeOperation="source-atop";
    sheet.fillStyle="rgba(255,211,114,.072)";
    sheet.fillRect(0,0,w,h);
    sheet.restore();
    const matte=plate(store,"matte",mw,mh);
    const rim=plate(store,"rim",mw,mh);
    const soft=plate(store,"soft",Math.ceil(mw*.26),Math.ceil(mh*.26));
    // Alpha comes from the combined silhouette, including each hooked claw,
    // all the whiskers and the moving brush at the end of the tail.
    matte.save();
    matte.globalCompositeOperation="copy";
    matte.imageSmoothingQuality="low";
    matte.drawImage(c,0,0,mw,mh);
    matte.globalCompositeOperation="source-in";
    matte.fillStyle="#ffc453";matte.fillRect(0,0,mw,mh);
    matte.restore();
    const unit=px*ratio;
    softened(soft,matte.canvas,Math.max(1.3,unit*.012));
    softened(rim,matte.canvas,Math.max(.91,unit*.0088));
    rim.save();
    rim.globalCompositeOperation="xor";
    rim.drawImage(matte.canvas,0,0);
    rim.globalCompositeOperation="source-in";
    rim.fillStyle="#fff1a2";rim.fillRect(0,0,mw,mh);
    rim.restore();
    const opacity=g.globalAlpha;
    g.save();g.resetTransform();
    const layer=(op,src,intensity)=>{
        g.globalCompositeOperation=op;
        g.globalAlpha=opacity*intensity;
        g.drawImage(src,-pad,-pad,w,h);
    };
    layer("lighter",soft.canvas,.46);
    layer("source-over",c,1);
    layer("overlay",matte.canvas,.424);
    layer("lighter",matte.canvas,.021);
    layer("lighter",rim.canvas,.785);
    g.restore();
}
