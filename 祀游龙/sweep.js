import { sin, cos, mix, clamp, phase, ease, out, pulse, win, tint, ellipse, glow, spark } from "./brush.js";
import { dragonHead, PROFILE } from "./head.js";
import { jet } from "./strike.js";

// The full-table version of the breath is a separate performance from the targeting strike:
// no seat coordinates are stored or broadcast, so every client produces the same sweep.
export const SWEEP_ENTER = .68;
export const SWEEP_FIRE = 1.05;
export const SWEEP_HIT = 1.32;
export const SWEEP_HOLD = 2.62;
export const SWEEP_FADE = 2.80;
export const SWEEP_END = 4.25;

// Native clock of the original 成竹在胸 jet. Its draw routine is reused unchanged, but
// time is stretched between milestones so the giant stream has time to cross the table.
function jetClock(t) {
    if (t < SWEEP_FIRE) return mix(.889, 1.102, ease(t, SWEEP_FIRE - .52, SWEEP_FIRE));
    if (t < SWEEP_HIT) return mix(1.102, 1.229, phase(t, SWEEP_FIRE, SWEEP_HIT));
    if (t < SWEEP_HOLD) return mix(1.229, 2.108, phase(t, SWEEP_HIT, SWEEP_HOLD));
    return mix(2.108, 2.269, phase(t, SWEEP_HOLD, SWEEP_FADE));
}

function headPose(t, W, H) {
    const unit = Math.min(H * .92, W * .58);
    const home = W * .055;
    const arrive = out(t, 0, SWEEP_ENTER);
    const inhale = win(t, .26, .93, SWEEP_FIRE - .04, SWEEP_FIRE + .06);
    const blow = win(t, SWEEP_FIRE - .06, SWEEP_FIRE + .08, SWEEP_HOLD, SWEEP_HOLD + .36);
    const leave = ease(t, SWEEP_HOLD + .33, SWEEP_END - .055);
    const kick = pulse(t - (SWEEP_FIRE + .06), .145);
    const x = mix(-unit * .62, home, arrive) - unit * .035 * inhale - unit * .065 * kick - unit * 1.32 * leave;
    const y = H * .43 + unit * .009 * sin((t - .18) * 2.4) * arrive - unit * .012 * pulse(t - (SWEEP_FIRE + .02), .16) + unit * .012 * leave;
    const angle = -.10 * (1 - arrive) - .045 * inhale + .075 * blow - .10 * leave;
    const open = clamp(.08 + .34 * inhale + .55 * blow + .12 * leave, 0, 1);
    const charge = clamp(.95 * win(t, .28, .93, SWEEP_HOLD - .05, SWEEP_HOLD + .45) + .15 * pulse(t - SWEEP_FIRE, .08), 0, 1);
    const alpha = 1 - ease(t, SWEEP_END - .36, SWEEP_END - .04);
    const scale = unit / PROFILE.unit;
    const dx = (PROFILE.throat[0] - PROFILE.pivot[0]) * scale;
    const dy = (PROFILE.throat[1] - PROFILE.pivot[1]) * scale;
    const ca = cos(angle), sa = sin(angle);
    return {
        x, y, size: unit, dir: 1, dive: false, angle, open, charge, alpha,
        mouth: [x + dx * ca - dy * sa, y + dx * sa + dy * ca],
    };
}

function backdrop(g, art, t, W, H) {
    const veil = win(t, .02, .42, SWEEP_FADE - .15, SWEEP_FADE + .42);
    if (veil > .002) {
        g.save();
        g.globalAlpha *= veil;
        g.fillStyle = tint(g, 0, 0, W, H, [
            [0, "rgba(1,7,10,.86)"], [.34, "rgba(1,10,13,.58)"], [.72, "rgba(2,11,13,.43)"], [1, "rgba(1,9,12,.58)"],
        ]);
        g.fillRect(-40, -40, W + 80, H + 80);
        glow(g, art.dark, W * .21, H * .46, Math.max(W * .38, H * .56), H * .84, .58);
        glow(g, art.dark, W * .93, H * .5, W * .22, H * .62, .20);
        g.restore();
    }
}

// One and the same engine jet as 成竹在胸, magnified uniformly. Its native distance is
// divided by the same factor, so the old flame folds, caustics, sparks and ink flecks keep
// their proportions while the breath now reaches the right edge of every screen size.
function body(g, art, t, W, H, pose, lite) {
    if (t < SWEEP_FIRE - .52 || t > SWEEP_FADE) return;
    const jt = jetClock(t);
    if (jt < .889 || jt > 2.269) return;
    const [mx, my] = pose.mouth;
    const right = W + Math.max(6, W * .002);
    const scale = Math.min(H * .0108, W * .0065);
    const naturalLength = (right - mx) / scale;
    g.save();
    g.translate(mx, my);
    g.scale(scale, scale);
    const proxy = { mouth: [0, 0], aim: 0, bend: 0, size: 385 };
    jet(g, art, jt, { x: naturalLength, y: 0 }, proxy, lite);
    g.restore();
}

function foreground(g, art, t, W, H, p, lite) {
    const [mx, my] = p.mouth;
    const fire = pulse(t - SWEEP_FIRE - .035, .065);
    const hit = pulse(t - SWEEP_HIT, .085);
    if (fire > .004) {
        g.save();
        g.globalCompositeOperation = "lighter";
        glow(g, art.ivory, mx, my, W * .19, H * .15, .38 * fire);
        glow(g, art.gold, mx, my, W * .27, H * .22, .25 * fire);
        g.restore();
    }
    if (hit > .004) {
        g.save();
        g.globalCompositeOperation = "lighter";
        const edge = W + Math.max(6, W * .002);
        glow(g, art.ivory, edge, H * .49, H * .19, H * .37, .23 * hit);
        glow(g, art.gold, edge, H * .49, H * .13, H * .43, .24 * hit);
        g.fillStyle = `rgba(255,249,221,${.18 * hit})`;
        g.fillRect(0, 0, W, H);
        g.restore();
    }
}

export function paintSweep(g, art, t, W, H, flags = {}) {
    const { lite = false } = flags;
    if (!art?.profile) return;
    const p = headPose(t, W, H);
    g.save();
    const shake = (10.5 * pulse(t - SWEEP_HIT, .10) + 3.4 * pulse(t - SWEEP_FIRE - .06, .11) + 2.0 * win(t, SWEEP_HIT + .05, SWEEP_HIT + .2, SWEEP_HOLD, SWEEP_FADE)) * (lite ? .65 : 1);
    g.translate(shake * sin(t * 133 + 1.4), shake * .68 * cos(t * 173));
    backdrop(g, art, t, W, H);
    // Warm aura under the head, matching the gold luminescence around the original dragon.
    const amb = win(t, .08, .5, SWEEP_FADE, SWEEP_FADE + .5);
    if (amb > .002) {
        glow(g, art.gold, p.x + p.size * .12, p.y + p.size * .01, p.size * 1.15, p.size * .74, (.095 + .035 * p.charge) * amb, -.035 * p.angle);
    }
    if (p.alpha > .002) {
        g.save();
        g.globalAlpha *= p.alpha;
        if (p.charge > .04) {
            g.shadowColor = "rgba(255,187,64,.92)";
            g.shadowBlur = p.size * (.018 + .038 * p.charge);
        }
        dragonHead(g, art, p, t, lite);
        g.restore();
    }
    body(g, art, t, W, H, p, lite);
    foreground(g, art, t, W, H, p, lite);
    g.restore();
}
