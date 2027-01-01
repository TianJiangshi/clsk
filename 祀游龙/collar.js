import { PI, sin, cos, mix, pulse, path, blade, tint, glow, spark, surface } from "./brush.js";

// A chased gold collar with a recessed dark face and two hooked ends. Both arcs are
// built around the same neck axis. The far arc is occluded by the moving spine.
const R=640, C=780, GAP=.148;
function castBand() {
    return surface(C,C,g=>{
        g.scale(.5,.5);
        g.translate(C,C);
        g.lineCap="round"; g.lineJoin="round";
        const grad=(stops)=>tint(g,-476,-616,513,599,stops);
        const metal=grad(["#503817","#fce799","#fff9d2","#a5813e","#4a331b","#e2c681","#fff5cc","#c7943f","#52391a","#f7db90"]);
        const recess=grad(["#362714","#835b21","#b8a16a","#534222","#392913","#776337","#d9bd7a","#856028","#392911"]);
        const engraving=grad(["#f5d98a","#fff4ba","#967431","#ffe588","#fff9c4","#f0d994","#fffce1","#fff3b4","#a87725"]);
        const stroke=(lo,hi,r,w,ink)=>{
            g.beginPath();g.arc(0,0,r,lo,hi);g.strokeStyle=ink;g.lineWidth=w;g.stroke();
        };
        const trace=(a,step,ctrl,paint,thick,outline=false)=>{
            const pp=[],ww=[],pieces=ctrl.length-1;
            for(let i=0;i<=pieces*5;i++) {
                const u=i/(pieces*5),v=u*pieces,j=Math.min(pieces-1,Math.floor(v)), f=v-j;
                const x=mix(ctrl[j][0],ctrl[j+1][0],f),d=mix(ctrl[j][1],ctrl[j+1][1],f);
                const ang=a+step*x;
                pp.push([(R+d)*cos(ang),(R+d)*sin(ang)]);
                ww.push(thick*(.085+sin(u*PI)**.64));
            }
            if(outline) blade(g,pp,ww.map(v=>v+1.6),"#392408");
            blade(g,pp,ww,paint);
        };
        function arc(a,b,tiles) {
            stroke(a,b,R,116,"#291a0b");
            stroke(a,b,R,111,metal);
            stroke(a,b,R,90,"#412e17");
            stroke(a,b,R,85,engraving);
            stroke(a,b,R,79,recess);
            for(const side of [-1,1]) {
                stroke(a,b,R+side*51,2.4,"#fff8cb");
                stroke(a,b,R+side*36,2,metal);
                stroke(a,b,R+side*32,1.6,"#2b190e");
            }
            // Repeating cloud and flame meanders, cut into the rim, not lettering.
            const step=(b-a)/tiles;
            for(let j=0;j<tiles;j++) {
                const q=a+j*step,s=j%2?1:-1;
                const line=(pts,w,ink=engraving)=>trace(q,step,pts.map(([x,y])=>[x,y*s]),ink,w,true);
                line([[0,-14],[.13,-20],[.3,-18],[.48,8],[.62,19],[.72,18],[.62,3],[.54,0],[.58,-9],[.8,-11],[.94,5],[1,14]],4.3);
                line([[.04,-3],[.18,-12],[.31,-8],[.45,11],[.58,23],[.41,21],[.31,13],[.25,4]],3.5);
                line([[.54,-21],[.72,-25],[.88,-16],[.95,-4],[.86,-9]],2.9);
                line([[.06,18],[.16,3],[.26,15],[.17,9],[.14,23]],3.6);
            }
        }
        // One continuous chased band. Place the paired ornaments under the
        // throat; the entire bridge across the neck stays unbroken.
        g.lineCap="butt";
        arc(-PI*.5,PI*1.5,24);
        {
            g.rotate(1.218);
            for(const s of [-1,1]) {
                g.save();g.scale(1,s);g.rotate(GAP);
                g.translate(R,2);
                const fin=()=>{
                    g.beginPath();g.moveTo(-52,131);
                    g.bezierCurveTo(-37,72,-102,86,-97,30);
                    g.quadraticCurveTo(-83,57,-57,42);
                    g.bezierCurveTo(-99,-13,-40,-50,-61,-87);
                    g.bezierCurveTo(-10,-76,-34,-32,-4,-25);
                    g.quadraticCurveTo(30,-78,90,-57);
                    g.bezierCurveTo(44,-26,57,5,53,26);
                    g.quadraticCurveTo(97,32,116,4);
                    g.bezierCurveTo(113,80,53,67,51,154);
                    g.bezierCurveTo(28,139,12,107,0,70);
                    g.quadraticCurveTo(-22,114,-52,131);g.closePath();
                };
                fin();g.fillStyle=tint(g,-81,-48,66,82,["#644922","#fff2b4","#d2b36f","#704e20","#ead19a","#fff9dc","#a57732"]);g.fill();
                g.strokeStyle="#382813"; g.lineWidth=5;g.stroke();
                fin();g.strokeStyle="#ffedb9";g.lineWidth=2.2;g.stroke();
                path(g,[[-40,-28],[-11,4],[30,-18],[4,16],[19,65],[-7,37],[-41,60],[-26,15]],"#695127");
                path(g,[[-36,-21],[-14,4],[18,-9],[-3,16],[11,55],[-9,30],[-31,46],[-16,11]],"#e4c990");
                g.restore();
            }
        }
    });
}
export function makeCollar() {
    const face=castBand(),rim=surface(C,C,g=>{
        g.drawImage(face,0,0);
        g.globalCompositeOperation="source-in";
        g.fillStyle=tint(g,0,51,0,C-33,["#3b2211","#c08d45","#502d16","#ffea99","#65451b","#281911"]);
        g.fillRect(0,0,C,C);
    });
    return {face,rim};
}

// A ring normal is the tangent of the neck, pointing from the skull to the
// shoulders. Positive local X is the rim closest to the viewer. In projection
// it falls on the shoulder side, where it must pass OVER the visible scales.
export function collarPose(p,rows,t) {
    const {size,dive,front,dir,charge}=p;
    const index=dive?5:dir>0?6:12;
    const point=rows[index],a=rows[1],b=rows[index+6];
    const cx=p.neckX-point.x*size, cy=p.neckY+point.y*size;
    const dx=a.x-b.x,dy=b.y-a.y;
    const neck=Math.atan2(dy,dx), root=Math.atan2(p.neckY-p.y,p.neckX-p.x);
    const hinge=Math.atan2(sin(root-neck),cos(root-neck));
    const spin=neck+hinge*(front?.29:dir>0?.26:.19);
    const pitch=Math.atan2(b.z-a.z,Math.hypot(dx,dy));
    const yaw=pitch*.59+(dive?.491:dir>0?.347:.322)+.013*sin(t*4.1);
    const radius=size*(dive?.402:.396);
    return {cx,cy,spin,radius,foreshorten:sin(yaw),depth:29*cos(yaw),charge};
}

export function collar(g,art,band,t,near,lite) {
    const {cx,cy,spin,radius,foreshorten,depth,charge}=band;
    const s=radius/R;
    const {face,rim}=art.collar;
    // Let the face cover the exposed thickness at both poles of the ellipse.
    const draw=layer=>{
        const bleed=near&&layer===face?Math.ceil(depth/foreshorten)+3:1;
        const x=near?-bleed:-C,w=C+bleed;
        g.drawImage(layer,(x+C)*.5,0,w*.5,C,x,-C,w,C*2);
    };
    g.save();
    g.imageSmoothingQuality="medium";
    g.translate(cx,cy);
    g.rotate(spin);g.scale(s,s);
    // Project both faces and the contrasting rim thickness along the normal.
    if(near) {
        g.save();
        g.scale(foreshorten,1);
        g.globalCompositeOperation="source-atop";
        g.strokeStyle=tint(g,0,-438,0,378,["#11070400","#13090286","#150a05aa","#1a0e047d","#160a0100"]);
        for(let i=0;i<3;i++) {
            g.beginPath();g.arc(55,17,R,-.73,.621);
            g.lineWidth=185-i*48;g.globalAlpha=.38;
            g.stroke();
        }
        g.restore();
    }
    g.save();
    g.translate(-depth,0);g.scale(foreshorten,1);
    draw(rim);
    g.restore();
    g.scale(foreshorten,1);
    draw(face);
    if(!lite){
        const count=near?2:1;
        for(let i=0;i<count;i++){
            const a=(near?(i?-.98:.84):3.58)+.29*cos(t*5+i*2);
            const x=R*cos(a),y=R*sin(a);
            glow(g,art.ivory,x,y,111,71,.31+.12*charge,a+PI*.5);
            spark(g,art,x,y,80,a+.91,.34+.54*pulse(t-1.086,.125));
        }
    }
    g.restore();
}

