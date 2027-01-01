import { sin, cos, mix, phase, ease, win, pulse, clamp, brushes } from "./brush.js";
import { splitHead, dragonHead, PROFILE, DIVING } from "./head.js";
import { makeCollar, collarPose, collar } from "./collar.js";
import { spine, serpent, scales } from "./spine.js";
import { talonAtlas } from "./claws.js";
import { jet, shock, focus } from "./strike.js";
import { beginDragon, finishDragon } from "./energy.js";

// All frames share the same dragon rig. The attack curves keep their original key times.
export const START = .34;
export const CRASH = 2.11 - START;
export const FINISH = 3.97 - START;
const ARRIVED = .883, FIRE = 1.102, SPENT = 2.202, LEAVE = 2.483;

export function buildAtlas(images) {
    const plates=scales();
    return { ...brushes(), plates, limbs:talonAtlas(plates), profile:splitHead(images.side,PROFILE),
        dive:splitHead(images.dive,DIVING), collar:makeCollar(), ink:images.splash };
}

// The rail and the incoming spine always originate outside the lower-right corner.
// Direction, firing distance and the two viewing angles are derived from this client's
// target portrait. No screen coordinates are sent or stored in the replay.
const shortest=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
function framing(rx,ry) {
    if (ry>.545) {
        const right=rx>.512;
        return {dive:true,dir:-1,front:right,
            sx:right?.56+.244*ease(rx,.498,.966):.334+.31*ease(rx,.05,.49),
            sy:right?.269+.097*ease(ry,.575,.93):.396+.025*ease(ry,.54,.85)};
    }
    if(rx>.573) {
        return {dive:false,dir:1,sx:.445+.29*ease(rx,.573,.963),sy:.578+.062*ease(ry,.17,.415)};
    }
    return {dive:false,dir:-1,sx:.417+.26*ease(rx,.116,.589),sy:.462+.113*ease(rx,.139,.572)+.069*ease(ry,.295,.517)};
}
export function calcPose(t,width,height,a,b,track={}) {
    const f=track.frame??={...framing(b.x/width,b.y/height),rx:b.x/width,ry:b.y/height};
    const {dive,dir,sx,sy,front}=f;
    const spec=dive?DIVING:PROFILE;
    const progress=phase(t,START,ARRIVED);
    const entry=progress*(1.035+progress*(.93-.965*progress));
    const release=ease(t,SPENT,LEAVE);
    const flight=phase(t,LEAVE,3.955);
    const travel=flight*flight*(2.055-1.055*flight);
    const charge=win(t,.902,1.15,2.076,2.233),open=win(t,ARRIVED,1.141,2.161,LEAVE);
    const unit=Math.min(385,height*.511,width*.353)*(dive?1:.961);
    const size=unit*(.756+.244*entry+.016*sin((t-1.08)*4.65)+.041*pulse(t-2.068,.099)-.063*release);
    const Y=height*sy;
    // Keep free space for the open jaw and the start of the jet on narrow tables.
    const gap=(dir<0?.746:.664)*unit, rise=Y-f.ry*height;
    const dx=Math.max(.151*unit,Math.sqrt(Math.max(0,gap*gap-rise*rise)));
    const X=front?width*sx:dir<0?Math.max(width*sx,f.rx*width+dx):Math.min(width*sx,f.rx*width-dx);
    const narrow=1-ease(width/height,.8,1.59);
    const right=dir>0 ? width*.917 : width+unit*(dive?.80-.341*narrow:.317);
    const bottom=height+unit*(dive?.32+.393*narrow:dir>0?.339:.27);
    const route=Math.atan2(bottom-Y,right-X), ca=cos(route),sa=sin(route);
    const drift=entry*unit*(.132*phase(t,1.047,2.199)+.019*pulse(t-2.068,.142));
    const beat=(.033*sin((t-.976)*5.577)-.018*pulse(t-2.066,.172))*ease(t,ARRIVED,.998)*unit;
    const planeX=mix(right,X,entry)-drift*ca-beat*sa;
    const planeY=mix(bottom,Y,entry)-drift*sa+beat*ca;
    const ship=Math.atan2(f.ry*height-(Y-.081*unit*sa),(f.rx*width-(X-.081*unit*ca))*dir);
    // Clear the opposite edge with the nose first, followed by the complete spine.
    // Distance accounts for the tail plume so the actor never fades on the board.
    const departure=dir<0 ? (dive?.099:clamp(route,.282,.898)) : 1.438;
    const edge=Math.min(X/cos(departure),Y/sin(departure));
    const distance=(edge+3.54*unit)*travel;
    const x=planeX-distance*cos(departure),y=planeY-distance*sin(departure);
    const ox=(spec.throat[0]-spec.pivot[0])/spec.unit;
    const oy=(spec.throat[1]-spec.pivot[1])/spec.unit;
    const muzzleAxis=Math.atan2(oy,ox);
    // The skull rides a rigid bearing on both legs of the flight. Only body waves,
    // mane and whiskers move then. Turn as the jaw opens, realign before takeoff.
    const cruise=track.cruise??=dive
        ? ship-.293
        : dir>0?Math.max(-1.545,ship-.294):ship+clamp(-route-ship,-.285,.285);
    const direct=Math.atan2(b.y-planeY,(b.x-planeX)*dir);
    const turn=ease(t,ARRIVED,FIRE)*(1-release);
    let forward=cruise;
    if(turn>0) {
        let steer=clamp(shortest(cruise,direct),-.391,.391);
        if(track.steer!=null&&t>track.last&&t-track.last<.21){
            const step=(t-track.last)*1.45;
            steer=clamp(steer,track.steer-step,track.steer+step);
        }
        track.steer=steer;
        forward+=steer*turn;
    }
    track.last=t;
    const angle=forward-muzzleAxis;
    const mouth=[x+dir*size*(ox*cos(angle)-oy*sin(angle)),y+size*(ox*sin(angle)+oy*cos(angle))];
    // Once the jet breaks, the impact and its particles keep the incident direction.
    const aim=track.impactAngle??Math.atan2(b.y-mouth[1],b.x-mouth[0]);
    if(t>=SPENT)track.impactAngle=aim;
    const aligned=Math.atan2(sin(forward),dir*cos(forward));
    const bend=clamp(shortest(aim,aligned),-.52,.52);
    const length=dive?.27:.238;
    const shoulder=front?.086+.211*(1-entry):0;
    const neckX=x+size*(-length*dir*cos(forward)+.042*ca+shoulder);
    const neckY=y+size*(-length*sin(forward)+.045*sa);
    const neckLift=dive? (front?-.267:-.094) : dir>0?1.432:clamp(-forward,.155,.843);
    const neckHeading=mix(neckLift,departure,release*.74);
    return {x,y,neckX,neckY,neckHeading,dir,dive,front,forward,angle,size,mouth,aim,open,charge,
        release,entry,route,bend,departure,travel,distance,width,height,hoverY:sy};
}

// The table stays visible throughout. Only the moving dragon and the point of contact
// contribute pixels to this transparent layer, including in the settings preview.
export function paint(g,art,elapsed,from,to,flags={}) {
    const {canvas:c}=g;
    g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,c.width,c.height);
    if(elapsed<=0||elapsed>=FINISH||!art.profile)return;
    const t=elapsed+START, d=Math.min(c.width/1030,c.height/698);
    const W=c.width/d,H=c.height/d,{lite}=flags;
    const seat=v=>({ x:v.x*W,y:v.y*H,w:(v.w||.1)*W,h:(v.h||.19)*H });
    const a=seat(from),b=seat(to),pose=calcPose(t,W,H,a,b,flags.track);
    g.save();g.scale(d,d);g.lineJoin="round";g.lineCap="round";
    const at=flags.hitAt??CRASH;
    const shake=6.3*pulse(elapsed-at,.096)+1.94*pulse(t-1.278,.15);
    g.translate(shake*sin(t*127),shake*.78*cos(t*161));
    focus(g,art,t,b,lite);
    const visible=ease(t,START,START+.068);
    if(visible>0) {
        g.save();g.globalAlpha*=visible;
        const rows=spine(pose,t),band=collarPose(pose,rows,t);
        const actor=beginDragon(g,art);
        collar(actor,art,band,t,false,lite);
        serpent(actor,art,pose,t,lite,rows);
        collar(actor,art,band,t,true,lite);
        dragonHead(actor,art,pose,t,lite);
        finishDragon(g,art,pose,t,lite);
        g.restore();
    }
    jet(g,art,t,b,pose,lite);
    shock(g,art,t,b,pose,lite,H,at+START);
    g.restore();
}
