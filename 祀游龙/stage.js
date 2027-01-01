import { buildAtlas, paint, CRASH, FINISH } from "./scene.js";
import { paintSweep, SWEEP_HIT, SWEEP_END } from "./sweep.js";

const SIZE = ["side", "dive", "splash"];
const FAST = 1.36;
const TRIAL = {
    left:[.075,.298], top:[.5,.174], right:[.925,.297],
    self:[.067,.864], lower:[.906,.792],
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

// Handles CSS scale, rotated game containers and UI mods that move the avatar within its seat.
function quarterTurns() {
    if (typeof DOMMatrixReadOnly === "undefined") return 0;
    const transform = window.getComputedStyle(document.body).transform;
    if (!transform || transform === "none") return 0;
    const m = new DOMMatrixReadOnly(transform);
    return (4 + Math.round(2 * Math.atan2(m.b, m.a) / Math.PI)) % 4;
}
function anchor(player, field, fallback, turn) {
    if (!player?.getBoundingClientRect) return fallback;
    const candidates = [player.node?.avatar, player, player.node?.avatar2];
    for (const node of candidates) {
        if (!node?.isConnected) continue;
        const b = node.getBoundingClientRect();
        if (b.width < 6 || b.height < 6 || b.width > field.width * .76 || b.height > field.height * .78) continue;
        const x = (b.left + .5 * b.width - field.left) / field.width;
        const y = (b.top + .5 * b.height - field.top) / field.height;
        if (x > 0 && x < 1 && y > 0 && y < 1) {
            const w = b.width / field.width, h = b.height / field.height;
            if (turn === 1) return { x: y, y: 1 - x, w: h, h: w };
            if (turn === 2) return { x: 1 - x, y: 1 - y, w, h };
            if (turn === 3) return { x: 1 - y, y: x, w: h, h: w };
            return { x, y, w, h };
        }
    }
    return fallback;
}

export function createStage(opts) {
    let ready, atlas, sound, live = null, generation = 0, releaseTimer = null;
    const asset = file => opts.url + file;
    const loadSound = () => {
        if (sound || typeof Audio !== "function" || !opts.volume()) return;
        try {
            sound = new Audio();
            sound.preload = "auto";
            sound.src = asset("ink.mp3");
        } catch (_) { sound = null; }
    };
    const prepare = () => {
        if (ready) return ready;
        const sources = {}, token = generation;
        loadSound();
        ready = Promise.all(SIZE.map(key => new Promise(done => {
            const im = new Image();
            im.decoding = "async";
            im.onerror = () => done();
            im.onload = () => { sources[key] = im; done(); };
            im.src = asset(key + ".webp");
        }))).then(() => {
            if (token !== generation) return;
            if (!sources.side || !sources.dive) throw new Error("龙首素材加载失败");
            // The ink is the only large texture first drawn at contact. Decode
            // ahead, without blocking play on clients that cannot warm it.
            if (sources.splash?.decode) sources.splash.decode().catch(() => {});
            atlas = buildAtlas(sources);
        }).catch(error => {
            if (token === generation) ready = null;
            console.warn("祀 · 素材加载失败", error);
        });
        return ready;
    };
    const speed = () => opts.mode() === "quick" ? FAST : opts.mode() === "off" ? 0 : 1;

    function stop() { live?.close(); }
    function release() {
        stop();
        clearTimeout(releaseTimer);
        ++generation;
        atlas = ready = null;
        if (sound) {
            sound.pause();
            sound.removeAttribute("src");
            sound.load();
            sound = null;
        }
    }
    function cue(job, rate, first, time) {
        loadSound();
        if (!sound || !opts.volume() || sound.error || document.hidden) return;
        try {
            const a = sound;
            job.audio = a;
            a.volume = opts.volume();
            a.playbackRate = rate;
            a.currentTime = first;
            a.play()?.then(() => {
                if (live !== job) return;
                const expected = first + (performance.now() - time) * .001 * rate;
                if (expected - a.currentTime > .24 && expected < FINISH) a.currentTime = expected;
                job.syncAt = first + .32 * rate;
            }).catch(() => {});
        } catch (_) { /* A muted or unavailable audio device must never block the skill. */ }
    }
    // Recover a small startup delay without cutting through the roar or the final impact.
    function syncAudio(job, t, rate) {
        if (!(t >= job.syncAt)) return;
        const a = job.audio;
        if (!a || a.paused || a.seeking || a.readyState < 2) return;
        job.syncAt = Infinity;
        try {
            if (job.adjusted) { a.playbackRate = rate; return; }
            const offset = t - a.currentTime;
            const untilHit = CRASH - t - .12;
            if (Math.abs(offset) < .043 || untilHit < .28) return;
            if (offset > .25) a.currentTime = t;
            else {
                a.playbackRate = clamp(rate * (1 + clamp(offset / untilHit, -.12, .14)), .25, 4);
                job.adjusted = true;
                job.syncAt = CRASH - .12;
            }
        } catch (_) { /* No timing correction on unsupported media implementations. */ }
    }
    function strike(target) {
        if (live && live.aim === target && live.hitAt === Infinity) {
            live.hitAt = Math.max(CRASH, (performance.now() - live.start) * .001 * live.playRate);
        }
    }
    function play(source, target, speedValue = speed(), demo = false, durationScale = 1, linked = false) {
        if (!demo && (!speedValue || opts.mode() === "off")) return Promise.resolve();
        if (demo && live && !live.demo) return Promise.resolve();
        stop();
        clearTimeout(releaseTimer);
        const playRate = clamp((speedValue || 1) / Math.max(.1, durationScale || 1), .25, 4);
        const hitMs = CRASH * 1000 / playRate;
        const endMs = FINISH * 1000 / playRate;
        const start = performance.now();
        let land;
        const landed = new Promise(resolve => { land = resolve; });
        const job = {
            demo, node: null, audio: null, raf: 0, impact: null, timeout: null,
            aim: target, start, playRate, hitAt: linked ? Infinity : CRASH,
            close() {
                if (live !== job) return;
                live = null;
                cancelAnimationFrame(job.raf);
                clearTimeout(job.impact);
                clearTimeout(job.timeout);
                job.node?.remove();
                if (job.audio) job.audio.pause();
                if (demo) releaseTimer = setTimeout(release, 45000);
                land();
            }
        };
        live = job;
        // Start the damage queue in a separate task just before contact.
        // The game never waits for another client, a paint or an audio callback.
        job.impact = setTimeout(land, linked ? Math.max(0, hitMs - 28) : hitMs + 60);
        job.timeout = setTimeout(job.close, endMs + 300);
        async function begin() {
            if (!atlas) await Promise.race([prepare(), sleep(demo ? 2000 : 300)]);
            if (live !== job) return;
            if (!atlas || !document.body) { job.close(); return; }
            const c = document.createElement("canvas");
            c.setAttribute("aria-hidden", "true");
            c.className = "clsk-si-ink";
            c.style.cssText = "position:fixed!important;inset:0!important;width:100%!important;height:100%!important;pointer-events:none!important;z-index:2147483646!important;display:block!important;user-select:none;transform:none!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important;";
            const ctx = c.getContext("2d", { alpha: true });
            if (!ctx) { job.close(); return; }
            job.node = c;
            document.body.appendChild(c);
            let lite = opts.lite(), slow = 0, prev = 0, orientation = 0, vw = 0, vh = 0, hit = false;
            let from = { x: .12, y: .81, w: .1, h: .22 }, to = { x: .735, y: .54, w: .11, h: .23 };
            if (demo) {
                const [x,y] = TRIAL[opts.previewSeat?.()] || TRIAL.left;
                to = {x,y,w:.09,h:.2};
            }
            const track = {};
            const time = demo ? performance.now() : start;
            if (demo) {
                clearTimeout(job.timeout);
                job.timeout = setTimeout(job.close, endMs + 180);
            }
            const clock = () => (performance.now() - time) * .001 * playRate;
            function frame() {
                if (live !== job) return;
                try {
                    const t = clock();
                    if (t >= FINISH || !c.isConnected) { job.close(); return; }
                    syncAudio(job, t, playRate);
                    // Keep the last pre-impact layout while the engine updates
                    // HP and moves the portrait for its own damage animation.
                    const contact = linked && vw && t > CRASH - .065 && t < CRASH + .132;
                    if (!contact) {
                        const field = c.getBoundingClientRect();
                        if (vw !== field.width || vh !== field.height) {
                            vw = field.width;
                            vh = field.height;
                            orientation = quarterTurns();
                        }
                        if (!hit) {
                            from = anchor(source, field, from, orientation);
                            to = anchor(target, field, to, orientation);
                        }
                    }
                    const w = Math.max(1, orientation % 2 ? vh : vw);
                    const h = Math.max(1, orientation % 2 ? vw : vh);
                    const limit = lite ? 950000 : 2050000;
                    const density = Math.min(Math.max(1, window.devicePixelRatio || 1), 2.2, Math.sqrt(limit / (w * h)));
                    const cw = Math.max(1, Math.round(w * density)), ch = Math.max(1, Math.round(h * density));
                    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
                    if (prev && t < CRASH - .20 && (t - prev) / playRate > .047 && ++slow === 4) lite = true;
                    prev = t;
                    paint(ctx, atlas, t, from, to, { lite, track, hitAt: job.hitAt });
                    if (!hit && t >= CRASH) { hit = true; if (!linked) land(); }
                    job.raf = requestAnimationFrame(frame);
                } catch (error) {
                    console.warn("祀 · 绘制已停止", error);
                    job.close();
                }
            }
            cue(job, playRate, clock(), performance.now());
            frame();
        }
        begin().catch(error => {
            console.warn("祀 · 无法开始演出", error);
            job.close();
        });
        return landed;
    }
    // Full-table "dragon crosses the screen" performance for the upgraded fourth skill.
    // Like play(), this resolves at contact so the host can settle damage while the
    // remaining canvas animation continues independently on every client.
    function sweep(source, speedValue = speed(), demo = false, durationScale = 1, linked = false) {
        if (!demo && (!speedValue || opts.mode() === "off")) return Promise.resolve();
        if (demo && live && !live.demo) return Promise.resolve();
        stop();
        clearTimeout(releaseTimer);
        const playRate = clamp((speedValue || 1) / Math.max(.1, durationScale || 1), .25, 4);
        const hitMs = SWEEP_HIT * 1000 / playRate;
        const endMs = SWEEP_END * 1000 / playRate;
        const start = performance.now();
        let land;
        const landed = new Promise(resolve => { land = resolve; });
        const job = {
            demo, node: null, audio: null, raf: 0, impact: null, timeout: null, start, playRate,
            close() {
                if (live !== job) return;
                live = null;
                cancelAnimationFrame(job.raf);
                clearTimeout(job.impact);
                clearTimeout(job.timeout);
                job.node?.remove();
                if (job.audio) job.audio.pause();
                if (demo) releaseTimer = setTimeout(release, 45000);
                land();
            }
        };
        live = job;
        job.impact = setTimeout(land, Math.max(0, hitMs - (linked ? 28 : 0)));
        job.timeout = setTimeout(job.close, endMs + 300);
        async function begin() {
            if (!atlas) await Promise.race([prepare(), sleep(demo ? 2000 : 300)]);
            if (live !== job) return;
            if (!atlas || !document.body) { job.close(); return; }
            const c = document.createElement("canvas");
            c.setAttribute("aria-hidden", "true");
            c.className = "clsk-si-ink clsk-si-sweep";
            c.style.cssText = "position:fixed!important;inset:0!important;width:100%!important;height:100%!important;pointer-events:none!important;z-index:2147483646!important;display:block!important;user-select:none;transform:none!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important;";
            const ctx = c.getContext("2d", { alpha: true });
            if (!ctx) { job.close(); return; }
            job.node = c;
            document.body.appendChild(c);
            let lite = opts.lite(), slow = 0, prev = 0, vw = 0, vh = 0, hit = false;
            const time = demo ? performance.now() : start;
            if (demo) {
                clearTimeout(job.timeout);
                job.timeout = setTimeout(job.close, endMs + 180);
            }
            const clock = () => (performance.now() - time) * .001 * playRate;
            function frame() {
                if (live !== job) return;
                try {
                    const t = clock();
                    if (t >= SWEEP_END || !c.isConnected) { job.close(); return; }
                    const field = c.getBoundingClientRect();
                    if (vw !== field.width || vh !== field.height) {
                        vw = field.width;
                        vh = field.height;
                    }
                    const w = Math.max(1, vw), h = Math.max(1, vh);
                    const limit = lite ? 950000 : 2050000;
                    const density = Math.min(Math.max(1, window.devicePixelRatio || 1), 2.2, Math.sqrt(limit / (w * h)));
                    const cw = Math.max(1, Math.round(w * density)), ch = Math.max(1, Math.round(h * density));
                    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
                    if (prev && t < SWEEP_HIT - .20 && (t - prev) / playRate > .047 && ++slow === 4) lite = true;
                    prev = t;
                    ctx.setTransform(density, 0, 0, density, 0, 0);
                    ctx.clearRect(0, 0, w, h);
                    paintSweep(ctx, atlas, t, w, h, { lite });
                    if (!hit && t >= SWEEP_HIT) { hit = true; if (!linked) land(); }
                    job.raf = requestAnimationFrame(frame);
                } catch (error) {
                    console.warn("祀 · 龙息绘制已停止", error);
                    job.close();
                }
            }
            cue(job, playRate, 0, performance.now());
            frame();
        }
        begin().catch(error => {
            console.warn("祀 · 无法开始龙息演出", error);
            job.close();
        });
        return landed;
    }
    return { prepare, play, strike, sweep, preview: () => play(null, null, 1, true), previewSweep: () => sweep(null, 1, true), speed, stop, release };
}
