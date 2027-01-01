// Shared drawing primitives. All random tables are seeded once, never regenerated in a frame.
export const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const sat = v => clamp(v, 0, 1);
export const phase = (t, a, b) => sat((t - a) / (b - a));
export function ease(t, a, b) { const q = phase(t, a, b); return q * q * (3 - 2 * q); }
export const out = (t, a, b) => 1 - (1 - phase(t, a, b)) ** 3;
export const win = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));
export const pulse = (v, scale) => Math.exp(-((v / scale) ** 2));
export function rng(seed) {
    return () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}
export function surface(width, height, draw) {
    const el = document.createElement("canvas");
    el.width = width; el.height = height;
    if (draw) draw(el.getContext("2d"), width, height);
    return el;
}
export function tint(ctx, x1, y1, x2, y2, colors) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    for (let j = 0; j < colors.length; j++) {
        const c = colors[j];
        if (Array.isArray(c)) g.addColorStop(c[0], c[1]);
        else g.addColorStop(j / (colors.length - 1), c);
    }
    return g;
}
export function dot(g, x, y, r, color) {
    g.fillStyle = color;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
export function ellipse(g, x, y, a, b, rot, color) {
    if (a <= 0 || b <= 0) return;
    g.fillStyle = color;
    g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); g.fill();
}
export function path(g, pts, ink, width = 0) {
    if (!pts.length) return;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    if (width > 0) { g.lineWidth = width; g.strokeStyle = ink; g.stroke(); }
    else { g.closePath(); g.fillStyle = ink; g.fill(); }
}
export function blade(g, pts, radii, color) {
    const n = pts.length;
    if (n < 2) return;
    g.beginPath();
    for (let side = 1; side >= -1; side -= 2) {
        for (let i = 0; i < n; i++) {
            const j = side === 1 ? i : n - i - 1, p = pts[j];
            const b = pts[Math.min(n - 1, j + 1)], a = pts[Math.max(j - 1, 0)];
            const dx = b[0] - a[0], dy = b[1] - a[1];
            const k = side * radii[j] / (Math.sqrt(dx * dx + dy * dy) || 1);
            g.lineTo(p[0] - dy * k, p[1] + dx * k);
        }
    }
    g.closePath(); g.fillStyle = color; g.fill();
}
export function cubic(p, u) {
    const v = 1 - u, a = v * v * v, b = 3 * u * v * v, c = 3 * u * u * v, d = u * u * u;
    return [a*p[0]+b*p[2]+c*p[4]+d*p[6], a*p[1]+b*p[3]+c*p[5]+d*p[7]];
}
export function trail(g, points, n, width, ink, a = 0, b = 1) {
    const ps = [], ws = [];
    for (let j = 0; j <= n; j++) {
        const u = mix(a, b, j / n);
        ps.push(typeof points === "function" ? points(u) : cubic(points, u));
        ws.push(typeof width === "function" ? width(u) : (1 - u * u) * width);
    }
    blade(g, ps, ws, ink);
}
export function stamp(g, im, x, y, w, h, angle = 0, alpha = 1) {
    if (!im || alpha < .002 || !w || !h) return;
    g.save(); g.translate(x, y);
    if (angle) g.rotate(angle);
    g.globalAlpha *= sat(alpha);
    g.drawImage(im, -w/2, -h/2, w, h);
    g.restore();
}
function halo(rgb, falloff) {
    return surface(256, 256, g => {
        const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        for (const [t, a] of falloff) grad.addColorStop(t, "rgba(" + rgb + "," + a + ")");
        g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
    });
}
export function glow(g, sprite, x, y, rx, ry, a, angle = 0) {
    if (!sprite || a < .003 || rx <= 0 || ry <= 0) return;
    g.save();
    g.globalCompositeOperation = "lighter";
    g.globalAlpha *= sat(a);
    if (angle) { g.translate(x, y); g.rotate(angle); x = y = 0; }
    g.drawImage(sprite, x - rx, y - ry, 2 * rx, 2 * ry);
    g.restore();
}
export function spark(g, art, x, y, len, angle, power, jade = false) {
    if (power < .003 || len < .4) return;
    const s = jade ? art.aqua : art.gold;
    g.save(); g.translate(x, y); g.rotate(angle); g.globalAlpha *= sat(power);
    glow(g, s, 0, 0, len * .68, len * .31, .68);
    glow(g, s, 0, 0, len * 1.07, 1 + .05 * len, .95);
    g.globalCompositeOperation = "lighter";
    const k = Math.max(.58, len * .027);
    path(g, [[-len,0],[-k,-k*.55],[0,-len*.34],[k,-k*.55],[len*.83,0],[k,k*.68],[0,len*.31],[-k,k*.68]], jade ? "#cdffff" : "#fff3bf");
    glow(g, art.ivory, 0, 0, len*.19, len*.19, .96);
    g.restore();
}

function wetInk(r, n, ink) {
    return surface(n,n,g => {
        g.translate(n/2,n/2);
        const steps = [2,3,5,7,11,17,21,29,41,73,103,167].map((v,i) => [v,r()*TAU,(.051+r()*.1)/(1 + i*.67)]);
        for (let level=0; level<14; level++) {
            const ps=[];
            for(let i=0;i<420;i++) {
                const a=i/420*TAU;
                let radius = 1;
                for(const [f,b,c] of steps) radius += c*sin(a*f+b+level*.08);
                radius *= (.32-level*.007)*(1+.022*r());
                ps.push([n*radius*cos(a), n*radius*sin(a)]);
            }
            g.globalAlpha=.088+.048*level; path(g,ps,ink);
        }
        for(let i=0; i<440; i++) {
            const a=r()*TAU, d=n*(.22+r()**2*.235), s=.4+r()**4*n*.024;
            g.globalAlpha=.1+r()*.85;
            ellipse(g,d*cos(a),d*sin(a),s*(1+r()),s*.88,a,ink);
        }
    });
}
// Tileable caustic field. A continuous stream uses this sheet twice at different speeds.
// The field is analytic and deterministic, and is built once when the character enters.
function river() {
    const r=rng(7149), n=640, h=112;
    const samples=Float32Array.from({length:256*256},()=>2*r()-1);
    function noise(x,y,tiles) {
        const i=Math.floor(x),j=Math.floor(y);
        let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
        const a=(j&255)*256,b=((j+1)&255)*256;
        const c=i&(tiles-1),d=(i+1)&(tiles-1);
        return mix(mix(samples[a+c],samples[a+d],u),mix(samples[b+c],samples[b+d],u),v);
    }
    const buffer=surface(768,216);
    const ctx=buffer.getContext("2d",{ willReadFrequently:true });
    const sheet=ctx.createImageData(n,h*2),rgba=sheet.data;
    {
        const N=4*n*h;
        for(let i=0;i<n;i++){
            const x=i/n, drift=sin(TAU*x*3)*.032+cos(TAU*x*7)*.016;
            const bulge=1+.135*sin(TAU*x*4)+.11*cos(TAU*x*7)+.048*cos(TAU*x*13);
            for(let j=0;j<h;j++){
                const y=(j+.5)*2/h-1;
                const q=noise(x*8,15+2*y,8);
                const v=(y+drift+.122*q)*bulge;
                const a=noise(16*x+q,28+v*8,16);
                const b=noise(32*x+.34*a,4+v*15+.75*a,32);
                const c=noise(64*x+.85*a,18+v*29+.73*b,64);
                const d=noise(128*x+c*.65,85+v*48+.85*b,128);
                const k=.53*a+.30*b+.14*c+.08*d;
                const radius=Math.abs(v)+k*.42;
                const edge=(1-ease(Math.abs(y),.79,.995))*(1-ease(radius,.345,.78));
                const ridge=1-Math.abs(sin(v*21+k*5+x*TAU*2));
                const fire=sat(1.076-radius*1.53+.23*a+.13*c+ridge**3*.43);
                const glitter=sat((b+d*.36+.2*c)*1.51+.36);
                const alpha=edge*sat(1.08+(.44-radius)*2+.5*c);
                const p=4*(j*n+i);
                rgba[p]=185+fire*180+glitter*26;
                rgba[p+1]=103+148*fire+glitter*42;
                rgba[p+2]=22+fire*fire*188+40*glitter;
                rgba[p+3]=255*alpha;
                rgba[p+N]=41+173*fire+48*glitter;
                rgba[p+N+1]=131+174*fire+42*glitter;
                rgba[p+N+2]=113+144*fire+44*glitter;
                rgba[p+N+3]=255*sat(alpha*.53+edge*(ridge*ridge*.47+.19*glitter));
            }
        }
    }
    const dst=ctx.createImageData(buffer.width,buffer.height);
    return {buffer,ctx,dst,n,h,src:new Uint32Array(rgba.buffer),out:new Uint32Array(dst.data.buffer)};
}

export function brushes() {
    const r = rng(1751);
    const bright = [[0,1],[.075,.89],[.2,.56],[.42,.23],[.69,.052],[1,0]];
    return {
        gold: halo("255,171,43", bright),
        ivory: halo("255,248,185",bright),
        aqua: halo("54,238,222",bright),
        ice: halo("166,250,244",bright),
        dark: halo("1,9,12",[[0,1],[.35,.9],[.78,.26],[1,0]]),
        river: river(),
        blot: wetInk(r,384,"#02090c"), stain:wetInk(r,320,"#063534"),
        dice: Array.from({length:512}, () => Array.from({length:10},r)),
    };
}
