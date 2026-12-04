// Generates src/components/marketing/landing-art.ts: the isometric figures on the landing page.
// Every figure is a list of parts (painted in order) so GSAP can animate each one; `[data-bit]` marks
// the pieces inside a part that arrive one after another. Run: node apps/web/scripts/art/build-landing.mjs
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./anatomy/iso-kit.mjs";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../src/components/marketing/landing-art.ts");

const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const bit = (...children) => `<g data-bit="">${children.join("")}</g>`;
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Text printed on the +y face of an upright panel (the face turned to the lower left).
const faceText = (P, x, y, z, text, { size = 7, tone = "mid", cls = "" } = {}) =>
  `<text class="iso-face-text ${cls}" data-tone="${tone}" transform="${k.sideMatrix([x, y], z, P, "left")}" font-size="${size}">${esc(text)}</text>`;
const topText = (P, x, y, z, text, { size = 7, tone = "mid", cls = "" } = {}) =>
  `<text class="iso-face-text ${cls}" data-tone="${tone}" transform="${k.topMatrix([x, y], z, P, "x")}" font-size="${size}">${esc(text)}</text>`;
// A thin box standing proud of a +y face: buttons, tiles and bars on an upright screen.
const onFace = (P, face, x, w, z0, z1, style = {}, r = 3) =>
  S(k.slabOf({ x, y: face, w, d: 3, r: Math.min(r, (z1 - z0) / 2) }, z0, z1 - z0, P, 3, 0.3), { tone: "hi", ...style });
const faceLine = (P, face, x0, x1, z, tone = "lo") => L(k.segment([x0, face, z], [x1, face, z], P), { tone, free: true });

const figures = {};
function figure(name, { width, height, label, extents, pad = 16 }, build) {
  const P = k.fitProjection(extents, width, height, { pad, azimuth: 45 });
  const parts = build(P, (p) => k.iso(p, P));
  figures[name] = { viewBox: `0 0 ${width} ${height}`, label, parts: parts.map(([id, body, enter = [0, 24]]) => ({ id, enter, svg: body })) };
  return P;
}

// Hero: a Doth workspace standing on its database. The live app window (a clinic booking page), the chat
// that asked for it, the previous version as a dashed ghost behind, and a live badge.
{
  const WIN = { x: -110, y: -30, w: 220, d: 16, r: 6 };
  const WIN_Z = [10, 214];
  const FACE = WIN.y + WIN.d;
  const CHAT = { x: -186, y: 46, w: 124, d: 14, r: 6 };
  const CHAT_Z = [36, 178];
  const CF = CHAT.y + CHAT.d;
  const GHOST = { x: -46, y: -96, w: 220, d: 16, r: 6 };
  const BADGE = { x: 100, y: 4, w: 58, d: 14, r: 6 };
  const R = 138;

  figure("hero", {
    width: 640, height: 720, pad: 10,
    label: "A Doth workspace on its database: the chat asking for a clinic booking site, the site running live beside it, and the previous version kept behind it.",
    extents: [...k.boxCorners(GHOST, 0, 236), ...k.boxCorners(CHAT, 0, CHAT_Z[1]), [R, -R, -150], [-R, R, -150], [0, R, -150], [R, 0, -150]],
  }, (P, at) => {
    const ghost = [];
    for (const z of [30, 236]) ghost.push(L(k.planOutline(GHOST, z, P, 6), { tone: "mid", dashed: true }));
    for (const [x, y] of k.corners(GHOST)) ghost.push(L(k.rise([x, y], 30, 236, P), { tone: "mid", dashed: true, free: true }));

    // The database the workspace stands on. The dashed rings continue it down into the dark band.
    const db = [];
    const edge = [[R * Math.SQRT1_2, -R * Math.SQRT1_2], [-R * Math.SQRT1_2, R * Math.SQRT1_2]];
    for (const z of [-150, -118, -86]) db.push(L(k.ring(0, 0, R, z, P, 96), { tone: "mid", dashed: true }));
    for (const [x, y] of edge) db.push(L(k.rise([x, y], -150, -60, P), { tone: "mid", dashed: true, free: true }));
    db.push(bit(S(k.cylinder(0, 0, R, -60, 26, P, 96, 0.8), { tone: "hi", halo: true })));
    db.push(bit(S(k.cylinder(0, 0, R, -34, 16, P, 96, 0.6), { tone: "hi", className: "iso-pine" })));
    db.push(bit(S(k.cylinder(0, 0, R, -18, 18, P, 96, 0.8), { tone: "hi" })));
    db.push(bit(S(k.cylinder(0, 0, 118, 0, 10, P, 96, 0.8), { tone: "hi", lit: true })));

    const win = [S(k.slabOf(WIN, WIN_Z[0], WIN_Z[1] - WIN_Z[0], P, 6, 1), { tone: "hi", halo: true, lit: true })];
    const bar = [WIN_Z[1] - 24, WIN_Z[1] - 8];
    win.push(bit(onFace(P, FACE, WIN.x + 8, WIN.w - 16, bar[0], bar[1], { className: "iso-pine" }, 4), faceText(P, WIN.x + 18, FACE + 3, bar[0] + 5, "doth.app/riverside-clinic", { size: 7.5, tone: "hi", cls: "iso-text-accent" })));
    win.push(bit(faceText(P, WIN.x + 14, FACE, WIN_Z[1] - 48, "Book a visit", { size: 15, tone: "hi" }), faceText(P, WIN.x + 14, FACE, WIN_Z[1] - 62, "Riverside Family Clinic", { size: 7, tone: "mid" })));
    const days = [0, 1, 2, 3, 4];
    const rows = [WIN_Z[1] - 96, WIN_Z[1] - 120, WIN_Z[1] - 144];
    const tiles = [];
    rows.forEach((z, r) => days.forEach((c) => {
      const pick = r === 1 && c === 2;
      tiles.push(onFace(P, FACE, WIN.x + 14 + c * 26, 20, z - 16, z, { className: pick ? "iso-accent" : "", lit: !pick }, 3));
    }));
    win.push(bit(tiles.join("")));
    const side = WIN.x + 154;
    win.push(bit(faceLine(P, FACE, side, side + 48, WIN_Z[1] - 84, "mid"), faceLine(P, FACE, side, side + 36, WIN_Z[1] - 96), faceLine(P, FACE, side, side + 42, WIN_Z[1] - 108), faceLine(P, FACE, side, side + 30, WIN_Z[1] - 120)));
    win.push(bit(onFace(P, FACE, side, 48, WIN_Z[1] - 160, WIN_Z[1] - 142, { className: "iso-pine" }, 4), faceText(P, side + 7, FACE + 3, WIN_Z[1] - 154, "Confirm", { size: 7, tone: "hi", cls: "iso-text-accent" })));

    const badge = [S(k.slabOf(BADGE, 140, 24, P, 6, 0.8), { tone: "hi", className: "iso-pine", halo: true })];
    badge.push(S(k.slabOf({ x: BADGE.x + 9, y: BADGE.y + BADGE.d, w: 7, d: 2, r: 3.5 }, 148, 7, P, 6, 0.3), { tone: "hi", className: "iso-accent", crease: "none" }));
    badge.push(faceText(P, BADGE.x + 21, BADGE.y + BADGE.d, 149, "Live", { size: 8, tone: "hi", cls: "iso-text-accent" }));

    const chat = [S(k.slabOf(CHAT, CHAT_Z[0], CHAT_Z[1] - CHAT_Z[0], P, 6, 1), { tone: "hi", halo: true, lit: true })];
    chat.push(bit(onFace(P, CF, CHAT.x + 30, 86, CHAT_Z[1] - 40, CHAT_Z[1] - 12, { className: "iso-pine" }, 5), faceText(P, CHAT.x + 36, CF + 3, CHAT_Z[1] - 20, "A booking site for", { size: 6.5, tone: "hi", cls: "iso-text-light" }), faceText(P, CHAT.x + 36, CF + 3, CHAT_Z[1] - 30, "my clinic", { size: 6.5, tone: "hi", cls: "iso-text-light" })));
    chat.push(bit(onFace(P, CF, CHAT.x + 8, 92, CHAT_Z[1] - 86, CHAT_Z[1] - 48, { lit: true }, 5), faceLine(P, CF + 3, CHAT.x + 16, CHAT.x + 84, CHAT_Z[1] - 58, "mid"), faceLine(P, CF + 3, CHAT.x + 16, CHAT.x + 70, CHAT_Z[1] - 68), faceLine(P, CF + 3, CHAT.x + 16, CHAT.x + 78, CHAT_Z[1] - 78)));
    chat.push(bit(onFace(P, CF, CHAT.x + 8, CHAT.w - 16, CHAT_Z[0] + 10, CHAT_Z[0] + 32, {}, 5), faceText(P, CHAT.x + 16, CF + 3, CHAT_Z[0] + 18, "Add opening hours", { size: 6, tone: "mid" }), onFace(P, CF + 3, CHAT.x + CHAT.w - 30, 16, CHAT_Z[0] + 14, CHAT_Z[0] + 28, { className: "iso-accent" }, 4)));

    return [
      ["ghost", ghost.join(""), [40, -30]],
      ["data", db.join(""), [0, 60]],
      ["app", win.join(""), [0, -70]],
      ["badge", badge.join(""), [30, 0]],
      ["chat", chat.join(""), [-60, 10]],
    ];
  });
}

// How it works: the studio. One plate gains a part per step: the chat (describe), the running preview and
// its database (build), the version stack (refine) and the live address (publish).
{
  const PLATE = { x: -170, y: -120, w: 340, d: 240, r: 10 };
  const TOPBAR = { x: -160, y: -112, w: 320, d: 16, r: 3 };
  const CHAT = { x: -160, y: -88, w: 104, d: 196, r: 6 };
  const PREVIEW = { x: -46, y: -88, w: 206, d: 196, r: 6 };
  const DB = [-120, 168];
  const LIVE = { x: 70, y: -140, w: 96, d: 34, r: 6 };
  const HISTORY = { x: 196, y: -40, w: 64, d: 88, r: 4 };

  figure("studio", {
    width: 640, height: 520, pad: 24,
    label: "The Doth studio: a chat beside the running app, its database, a stack of saved versions and a live web address.",
    extents: [...k.boxCorners(PLATE, -8, 0), ...k.boxCorners(LIVE, 0, 56), ...k.boxCorners(HISTORY, 0, 30), [DB[0], DB[1] + 26, -40]],
  }, (P, at) => {
    const plate = [`<path class="iso-halo" d="${k.haloOf(PLATE, -8, 8, P)}"/>`, S(k.slabOf(PLATE, -8, 8, P, 8, 1), { tone: "hi" })];
    plate.push(S(k.slabOf(TOPBAR, 0, 3, P, 3, 0.4), { tone: "hi" }));
    plate.push(k.dotsSvg([0, 7, 14].map((dx) => at([TOPBAR.x + 8 + dx, TOPBAR.y + 8, 3])), { size: 1, tone: "hi" }));

    const data = [];
    for (let i = 0; i < 3; i++) data.push(bit(S(k.cylinder(DB[0], DB[1], 26, -40 + i * 12, 10, P, 48, 0.6), { tone: "hi", halo: i === 0 })));
    data.push(L(k.ring(DB[0], DB[1], 16, -4, P, 40), { tone: "faint" }));

    const z = 10;
    const chat = [S(k.slabOf(CHAT, 0, z, P, 6, 0.8), { tone: "hi" })];
    [{ x: CHAT.x + 30, y: CHAT.y + 10, w: 66, d: 22 }, { x: CHAT.x + 8, y: CHAT.y + 40, w: 76, d: 34 }, { x: CHAT.x + 36, y: CHAT.y + 82, w: 60, d: 18 }, { x: CHAT.x + 8, y: CHAT.y + 108, w: 70, d: 28 }]
      .forEach((b, i) => chat.push(bit(S(k.slabOf({ ...b, r: 4 }, z, 2, P, 4, 0.3), { tone: "hi", className: i % 2 ? "" : "iso-pine" }))));
    const input = { x: CHAT.x + 8, y: CHAT.y + CHAT.d - 34, w: CHAT.w - 16, d: 26, r: 5 };
    chat.push(S(k.slabOf(input, z, 3, P, 5, 0.4), { tone: "hi" }), L(k.lineOnTop([input.x + 8, input.y + 13], [input.x + 52, input.y + 13], z + 3, P), { tone: "lo", free: true }));

    const pz = 14;
    const preview = [S(k.slabOf(PREVIEW, 0, pz, P, 6, 0.8), { tone: "hi", lit: true })];
    const ui = (plan, h, style = {}) => S(k.slabOf(plan, pz, h, P, 3, 0.4), { tone: "hi", ...style });
    preview.push(bit(ui({ x: PREVIEW.x + 10, y: PREVIEW.y + 10, w: PREVIEW.w - 20, d: 14, r: 3 }, 2, { className: "iso-pine" })));
    const hero = [ui({ x: PREVIEW.x + 10, y: PREVIEW.y + 32, w: 112, d: 58, r: 4 }, 6)];
    for (const dy of [12, 22, 32]) hero.push(L(k.lineOnTop([PREVIEW.x + 20, PREVIEW.y + 32 + dy], [PREVIEW.x + 20 + (dy === 12 ? 80 : 56), PREVIEW.y + 32 + dy], pz + 6, P), { tone: "lo", free: true }));
    hero.push(ui({ x: PREVIEW.x + 20, y: PREVIEW.y + 74, w: 36, d: 10, r: 3 }, 2, { className: "iso-accent" }));
    preview.push(bit(...hero));
    preview.push(bit(...[18, 30, 24, 40].map((h, i) => ui({ x: PREVIEW.x + 136 + i * 15, y: PREVIEW.y + 64, w: 10, d: 24, r: 1.5 }, h))));
    preview.push(bit(...[0, 1, 2].flatMap((i) => [
      ui({ x: PREVIEW.x + 10 + i * 64, y: PREVIEW.y + 104, w: 58, d: 74, r: 4 }, 4),
      L(k.lineOnTop([PREVIEW.x + 18 + i * 64, PREVIEW.y + 160], [PREVIEW.x + 50 + i * 64, PREVIEW.y + 160], pz + 4, P), { tone: "lo", free: true }),
    ])));

    const history = [0, 1, 2].map((i) => {
      const sheet = { ...HISTORY, x: HISTORY.x - i * 8, y: HISTORY.y - i * 8 };
      return bit(S(k.slabOf(sheet, i * 10, 3, P, 4, 0.4), { tone: "hi", halo: i === 0 }), L(k.lineOnTop([sheet.x + 10, sheet.y + 14], [sheet.x + 44, sheet.y + 14], i * 10 + 3, P), { tone: "lo", free: true }));
    });

    const live = [S(k.cylinder(LIVE.x + 18, LIVE.y + 26, 2.4, 0, 50, P, 16), { tone: "hi" })];
    live.push(S(k.slabOf(LIVE, 50, 6, P, 5, 0.6), { tone: "hi", className: "iso-pine", halo: true }));
    live.push(topText(P, LIVE.x + 30, LIVE.y + 21, 56, "doth.app", { size: 9, tone: "hi", cls: "iso-text-accent" }));
    live.push(k.dotsSvg([at([LIVE.x + 12, LIVE.y + 17, 56])], { size: 1.6, tone: "hi" }).replace("iso-dots", "iso-dots iso-dots-accent"));

    return [["plate", plate.join("")], ["data", data.join(""), [0, 40]], ["chat", chat.join(""), [0, -30]], ["preview", preview.join(""), [0, -50]], ["history", history.join(""), [20, -30]], ["live", live.join(""), [0, -60]]];
  });
}

// Founders: a live shop in front of customers: a header, three product tiles and a checkout button.
{
  const SHOP = { x: -110, y: -80, w: 220, d: 160, r: 10 };
  figure("founders", { width: 480, height: 340, label: "A live app built with Doth: a header, three product tiles and a checkout button.", extents: [...k.boxCorners(SHOP, -6, 0), [0, 0, 44]] }, (P) => {
    const base = [S(k.slabOf(SHOP, -6, 6, P, 8, 1), { tone: "hi", halo: true }), L(k.planOutline(k.insetPlan(SHOP, 6), 0, P), { tone: "faint" })];
    const header = S(k.slabOf({ x: SHOP.x + 14, y: SHOP.y + 14, w: SHOP.w - 28, d: 16, r: 3 }, 0, 3, P, 3, 0.4), { tone: "hi", className: "iso-pine" });
    const tiles = [-92, -28, 36].map((x, i) => {
      const tile = { x, y: -44, w: 56, d: 64, r: 5 };
      const out = [S(k.slabOf(tile, 0, 4, P, 4, 0.5), { tone: "hi" })];
      const c = [x + 28, -20];
      if (i === 0) out.push(S(k.cylinder(c[0], c[1], 14, 4, 30, P, 40, 0.6), { tone: "hi", lit: true }), L(k.sideArc(c[0], c[1], 14, 18, P, 24), { tone: "faint" }));
      if (i === 1) out.push(S(k.slabOf({ x: c[0] - 14, y: c[1] - 14, w: 28, d: 28, r: 3 }, 4, 22, P, 3, 0.5), { tone: "hi", lit: true }));
      if (i === 2) out.push(S(k.cylinder(c[0], c[1], 16, 4, 6, P, 40, 0.6), { tone: "hi", lit: true }), S(k.cylinder(c[0], c[1], 10, 10, 10, P, 32, 0.5), { tone: "hi", lit: true }));
      for (const dy of [52, 58]) out.push(L(k.lineOnTop([x + 8, -44 + dy], [x + (dy === 52 ? 40 : 28), -44 + dy], 4, P), { tone: "lo", free: true }));
      return bit(...out);
    });
    const buy = { x: 40, y: 34, w: 56, d: 26, r: 6 };
    const button = [S(k.slabOf(buy, 0, 6, P, 5, 0.6), { tone: "hi", className: "iso-accent" }), L(k.lineOnTop([buy.x + 16, buy.y + 13], [buy.x + 40, buy.y + 13], 6, P), { tone: "hi", free: true })];
    for (const dy of [40, 50]) base.push(L(k.lineOnTop([-92, dy], [dy === 40 ? -10 : -40, dy], 0, P), { tone: "lo", free: true }));
    return [["base", base.join("")], ["header", header, [0, -20]], ["tiles", tiles.join(""), [0, -30]], ["button", button.join(""), [0, -40]]];
  });
}

// Freelancers: a sheet of code packed into a project ready to hand to the client.
{
  const CODE = { x: -130, y: -90, w: 120, d: 150, r: 8 };
  const BOX = { x: 30, y: -104, w: 66, d: 66, r: 6 };
  figure("freelancers", { width: 480, height: 340, label: "A sheet of code packed into a project that is ready to hand to a client.", extents: [...k.boxCorners(CODE, 0, 8), ...k.boxCorners(BOX, 0, 50)] }, (P, at) => {
    const route = L(k.onTop([[-70, -40], [63, -40], [63, -71]], 0, P), { tone: "mid", flow: true, free: true });
    const code = [S(k.slabOf(CODE, 0, 8, P, 6, 0.8), { tone: "hi", halo: true }), L(k.lineOnTop([CODE.x + 18, CODE.y + 10], [CODE.x + 18, CODE.y + CODE.d - 10], 8, P), { tone: "faint", free: true })];
    [[0, 60], [1, 44], [1, 70], [2, 36], [2, 52], [1, 30], [0, 20], [0, 64], [1, 48], [1, 40], [0, 24]].forEach(([indent, len], i) => {
      const y = CODE.y + 16 + i * 12;
      const x = CODE.x + 28 + indent * 12;
      code.push(bit(L(k.lineOnTop([x, y], [Math.min(x + len, CODE.x + CODE.w - 12), y], 8, P), { tone: i === 3 ? "hi" : "lo", free: true })));
    });
    const box = [S(k.slabOf(BOX, 0, 36, P, 4, 0.6), { tone: "hi", halo: true, lit: true }), L(k.sideSeam(BOX, 28, P, 4), { tone: "faint" })];
    const tag = { x: BOX.x + 16, y: BOX.y + 20, w: 32, d: 24, r: 4 };
    const lid = [S(k.slabOf(k.insetPlan(BOX, -3), 36, 8, P, 4, 0.6), { tone: "hi", className: "iso-pine" }), S(k.slabOf(tag, 44, 3, P, 4, 0.4), { tone: "hi", className: "iso-accent" }), k.dotsSvg([at([tag.x + 8, tag.y + 12, 47])], { size: 1.2, tone: "hi" })];
    return [["code", code.join("")], ["route", route, [0, 0]], ["box", box.join(""), [0, 30]], ["lid", lid.join(""), [0, -50]]];
  });
}

// Teams: an operations dashboard with a status gauge, a bar chart and a table of records.
{
  const DASH = { x: -120, y: -95, w: 240, d: 190, r: 10 };
  figure("teams", { width: 480, height: 340, label: "An operations dashboard built with Doth: a status gauge, a bar chart and a table of records.", extents: [...k.boxCorners(DASH, -6, 0), [-14, -40, 22], [100, -70, 46]] }, (P, at) => {
    const base = [S(k.slabOf(DASH, -6, 6, P, 8, 1), { tone: "hi", halo: true }), L(k.planOutline(k.insetPlan(DASH, 6), 0, P), { tone: "faint" }), S(k.slabOf({ x: DASH.x + 14, y: DASH.y + 14, w: 30, d: DASH.d - 28, r: 4 }, 0, 3, P, 3, 0.4), { tone: "hi", className: "iso-pine" })];
    const g = [-14, -40];
    const t = k.radialTicks(g[0], g[1], 20, 36, 3, 20, [2.5, 5], P, -Math.PI * 0.75, Math.PI * 1.5);
    const gauge = [S(k.cylinder(g[0], g[1], 32, 0, 14, P, 56, 0.7), { tone: "hi" }), S(k.cylinder(g[0], g[1], 26, 14, 6, P, 56, 0.6), { tone: "hi", className: "iso-accent" }), L(k.ring(g[0], g[1], 20, 20, P, 128), { tone: "mid" }), L(t.minor, { tone: "mid" }), L(t.major, { tone: "hi", free: "start" }),
      bit(L(k.lineOnTop(g, [g[0] + 12, g[1] - 11], 20, P), { tone: "hi", free: true }), k.dotsSvg([at([g[0], g[1], 20])], { size: 1.4, tone: "hi" }))];
    const bars = [18, 30, 24, 40, 34].map((h, i) => bit(S(k.slabOf({ x: 38 + i * 14, y: -76, w: 9, d: 16, r: 1.2 }, 0, h, P, 2, 0.3), { tone: "hi", lit: i === 3 })));
    const table = [L(k.lineOnTop([-62, 78], [100, 78], 0, P), { tone: "faint" }), L(k.lineOnTop([-62, 18], [-62, 78], 0, P), { tone: "faint" }), L(k.lineOnTop([100, 18], [100, 78], 0, P), { tone: "faint" })];
    for (let r = 0; r < 4; r++) {
      const y = 18 + r * 15;
      table.push(bit(L(k.lineOnTop([-62, y], [100, y], 0, P), { tone: "faint" }), L(k.lineOnTop([-54, y + 7.5], [-54 + 30 + (r % 2) * 14, y + 7.5], 0, P), { tone: "lo", free: true }), k.dotsSvg([at([86, y + 7.5, 0])], { size: 1.1, tone: r === 2 ? "mid" : "hi" })));
    }
    return [["base", base.join("")], ["table", table.join(""), [0, 0]], ["gauge", gauge.join(""), [0, -30]], ["bars", bars.join(""), [0, -30]]];
  });
}

// Closing call to action: a published app with its live address raised above it.
{
  const APP = { x: -110, y: -80, w: 220, d: 160, r: 10 };
  const LIVE = { x: -40, y: -100, w: 120, d: 36, r: 7 };
  figure("live", { width: 480, height: 360, label: "A published app with its live web address raised above it.", extents: [...k.boxCorners(APP, -6, 0), ...k.boxCorners(LIVE, 0, 96)] }, (P, at) => {
    const app = [S(k.slabOf(APP, -6, 6, P, 8, 1), { tone: "hi", halo: true, lit: true }), S(k.slabOf({ x: APP.x + 12, y: APP.y + 12, w: APP.w - 24, d: 14, r: 3 }, 0, 3, P, 3, 0.4), { tone: "hi", className: "iso-pine" })];
    app.push(bit(S(k.slabOf({ x: APP.x + 12, y: APP.y + 36, w: 120, d: 60, r: 4 }, 0, 6, P, 4, 0.5), { tone: "hi" }), S(k.slabOf({ x: APP.x + 22, y: APP.y + 78, w: 40, d: 10, r: 3 }, 6, 2, P, 3, 0.3), { tone: "hi", className: "iso-accent" })));
    app.push(bit(...[0, 1, 2].map((i) => S(k.slabOf({ x: APP.x + 12 + i * 68, y: APP.y + 108, w: 60, d: 40, r: 4 }, 0, 4, P, 4, 0.4), { tone: "hi" }))));
    const mast = S(k.cylinder(LIVE.x + 20, LIVE.y + 28, 3, 0, 90, P, 16), { tone: "hi" });
    const tag = [S(k.slabOf(LIVE, 90, 7, P, 6, 0.6), { tone: "hi", className: "iso-pine", halo: true }), topText(P, LIVE.x + 34, LIVE.y + 22, 97, "doth.app", { size: 11, tone: "hi", cls: "iso-text-accent" }), k.dotsSvg([at([LIVE.x + 16, LIVE.y + 18, 97])], { size: 2, tone: "hi" }).replace("iso-dots", "iso-dots iso-dots-accent")];
    return [["app", app.join("")], ["mast", mast, [0, 40]], ["tag", tag.join(""), [0, -60]]];
  });
}

const file = `// Generated by scripts/art/build-landing.mjs. Do not edit by hand.
export type IsoPart = { id: string; enter: [number, number]; svg: string };
export type IsoFigureArt = { viewBox: string; label: string; parts: IsoPart[] };
export const FIGURES = ${JSON.stringify(figures)} satisfies Record<string, IsoFigureArt>;
export type FigureName = keyof typeof FIGURES;
`;
writeFileSync(OUT, file);
console.log(`wrote ${OUT} (${file.length} bytes)`);
