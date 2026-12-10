// Final deck in the presentation_style template: few words on slides, detail in speaker notes.
// Run: NODE_PATH=<dir with pptxgenjs> PPTX_SKILL=<pptx skill dir> node build_deck.js final_deck.pptx
const path = require("path");
const os = require("os");
const pptxgen = require("pptxgenjs");
const S = require(path.join(os.homedir(), "Code/Always/presentation_style/lab_style.js"));
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");
const NOTES = require("./notes.json");
const RESULTS = require("./results.json"); // from the reachability solve (outputs_dev/v12_reach/solver.json)
const A = (f) => path.join(__dirname, "assets", f);

const { HEX, W, M, GAP, CONTENT_Y, CONTENT_H } = S;
const FOOT = "EEL4930 · Comparing Coaching Policies in 3v3 Ultimate";

// Card with a small label, a big head and at most one short line.
function block(s, x, y, w, h, label, head, line, opts = {}) {
  S.card(s, x, y, w, h);
  let cy = y + 0.3;
  if (label) { S.caption(s, label, x + 0.3, cy, w - 0.6, 0.3, { bold: true, color: opts.labelColor ?? HEX.muted, fontSize: 12 }); cy += 0.45; }
  if (head) { s.addText(head, { x: x + 0.3, y: cy, w: w - 0.6, h: opts.headH ?? 0.9, fontSize: opts.headSize ?? 26, bold: true, color: HEX.ink, margin: 0, valign: "top", isTextBox: true }); cy += (opts.headH ?? 0.9) + 0.1; }
  if (line) s.addText(line, { x: x + 0.3, y: cy, w: w - 0.6, h: y + h - cy - 0.2, fontSize: opts.lineSize ?? 18, color: HEX.ink2, margin: 0, valign: "top", isTextBox: true });
}
function cols(n, y, h) {
  const w = (W - 2 * M - (n - 1) * GAP) / n;
  return [...Array(n)].map((_, i) => [M + i * (w + GAP), y, w, h]);
}
function content(pres, title, i) {
  const s = pres.addSlide({ masterName: "Content" });
  s.addText(title, { placeholder: "title" });
  if (NOTES[i]) s.addNotes(NOTES[i]);
  return s;
}
function bigLine(s, runs, y) {
  s.addText(runs, { x: M, y, w: W - 2 * M, h: 0.8, fontSize: 24, margin: 0, valign: "middle", isTextBox: true, color: HEX.ink });
}

(async () => {
  const pres = new pptxgen();
  S.setup(pres, { title: "Comparing Coaching Policies in 3v3 Ultimate", footer: FOOT });
  const Y = CONTENT_Y + 0.3;

  // 1 Title
  let s = pres.addSlide({ masterName: "Title" });
  s.addText("Comparing Coaching Policies in 3v3 Ultimate", { placeholder: "title" });
  s.addText("Harrison Chojnowski · William Le · EEL4930", { placeholder: "body" });
  s.addNotes(NOTES[0]);

  // 2 Motivation
  s = content(pres, "Motivation", 1);
  const m = cols(3, Y, 2.6);
  block(s, ...m[0], "REAL GAME", "Too big to solve");
  block(s, ...m[1], "ABSTRACT MODEL", "Solved exactly");
  block(s, ...m[2], "BACK IN THE REAL GAME", "What does it cost?", null, { labelColor: HEX.coral });
  bigLine(s, [{ text: "The guarantee only covers the model.", options: { color: HEX.ink2 } }], Y + 3.0);

  // 3 Question
  s = content(pres, "Which coach wins?", 2);
  const p = cols(3, Y, 2.6);
  block(s, ...p[0], "SOLVED", "Calculator", "Exact on a blurry game", { labelColor: HEX.blue });
  block(s, ...p[1], "DESIGNED", "Dominator", "Only as good as its reads");
  block(s, ...p[2], "GENERATED", "LLM coach", "Sees all, reasons alone");
  bigLine(s, [{ text: "Does the solved value predict real points?", options: { color: HEX.ink2 } }], Y + 3.0);

  // 4 The game
  s = content(pres, "The game", 3);
  S.card(s, M, CONTENT_Y, 3.0, CONTENT_H);
  s.addImage({ path: A("field.png"), x: M + 0.25, y: CONTENT_Y + 0.2, w: 2.5, h: 5.0 });
  const gx = M + 3.0 + GAP, gw = W - M - gx;
  ["3v3 on a 10 × 20 grid", "Turns alternate", "Throw within 3 turns", "Score: catch in the end zone"]
    .forEach((t, i) => s.addText(t, { x: gx, y: CONTENT_Y + 0.2 + i * 0.75, w: gw, h: 0.6, fontSize: 24, color: HEX.ink, margin: 0, valign: "middle", isTextBox: true, bullet: { code: "25CF" } }));
  block(s, gx, CONTENT_Y + 3.4, gw, CONTENT_H - 3.4, "FORMALLY", "Turn-based stochastic game, ~10¹³ states", null, { labelColor: HEX.blue, headSize: 24 });

  // 5 Challenges
  s = content(pres, "Challenges", 4);
  const c = cols(3, Y, 2.6);
  block(s, ...c[0], "STATE EXPLOSION", "~10¹³ positions", "Must abstract");
  block(s, ...c[1], "FAIR PLAYBOOK", "Real sets ≠ grid", "Simplified set");
  block(s, ...c[2], "LLM COST", "One call per move", "Fewer games");

  // 6 Catch model
  s = content(pres, "Catch model", 5);
  bigLine(s, [{ text: "P(catch) = ", options: { color: HEX.ink2 } }, { text: "distance", options: { bold: true, color: HEX.blue } }, { text: " × ", options: { color: HEX.ink2 } }, { text: "pressure", options: { bold: true } }, { text: " × ", options: { color: HEX.ink2 } }, { text: "lane", options: { bold: true } }], Y);
  const g = cols(3, Y + 1.1, 2.4);
  block(s, ...g[0], "DISTANCE", "97% → 58%", "10 to 60 yd, 84k UFA throws", { labelColor: HEX.blue });
  block(s, ...g[1], "PRESSURE", "Close + in front", "Cuts the odds most");
  block(s, ...g[2], "CALIBRATED", "Matches UFA", "One pressure knob");

  // 7 Calculator
  s = content(pres, "The Calculator", 6);
  S.card(s, M, CONTENT_Y, 4.9, CONTENT_H);
  s.addImage({ path: A("field_real.png"), x: M + 0.35, y: CONTENT_Y + 0.35, w: 1.75, h: 3.5 });
  s.addImage({ path: A("arrow.png"), x: M + 2.25, y: CONTENT_Y + 1.95, w: 0.39, h: 0.19 });
  s.addImage({ path: A("field_abstract.png"), x: M + 2.8, y: CONTENT_Y + 0.35, w: 1.75, h: 3.5 });
  S.caption(s, "~10¹³ POSITIONS", M + 0.2, CONTENT_Y + 4.0, 2.1, 0.3, { bold: true, align: "center", fontSize: 12 });
  S.caption(s, "182,250 STATES", M + 2.65, CONTENT_Y + 4.0, 2.1, 0.3, { bold: true, align: "center", fontSize: 12, color: HEX.blue });
  const sx = M + 4.9 + GAP, sw = W - M - sx;
  ["Abstract: zones + nearest defender", "Simulate: sampled transitions", "Solve: value iteration + attractors", "Play: exact next step + solved value"].forEach((t, i) => {
    const y = CONTENT_Y + 0.1 + i * 0.95;
    s.addText(String(i + 1), { x: sx, y, w: 0.55, h: 0.55, shape: "ellipse", fill: { color: HEX.blue }, color: HEX.white, bold: true, fontSize: 18, align: "center", valign: "middle", margin: 0 });
    s.addText(t, { x: sx + 0.8, y, w: sw - 0.8, h: 0.55, fontSize: 22, color: HEX.ink, margin: 0, valign: "middle", isTextBox: true });
  });
  s.addText([{ text: "Blind spot: ", options: { bold: true } }, { text: "exact defender positions" }],
    { x: sx, y: CONTENT_Y + 4.3, w: sw, h: 0.65, shape: "roundRect", rectRadius: 0.12, fill: { color: HEX.coral }, color: HEX.white, fontSize: 20, margin: [0, 15, 0, 15], valign: "middle" });

  // 8 Solution algorithms
  s = content(pres, "Value iteration and attractors", 7);
  const lw = 7.0;
  S.card(s, M, CONTENT_Y, lw, CONTENT_H);
  S.caption(s, "ONE POSSESSION = REACHABILITY GAME", M + 0.3, CONTENT_Y + 0.3, lw - 0.6, 0.3, { bold: true, color: HEX.blue, fontSize: 12 });
  const rows = [["Algorithm", "Gives"],
                ["Max-reachability value iteration", "P(score)"],
                ["Game attractor", "Positive region"],
                ["Almost-sure attractor (APre)", "Almost-sure region"]];
  s.addTable(rows.map((r, i) => r.map((t) => ({ text: t, options: { bold: i === 0, color: i === 0 ? HEX.muted : HEX.ink, fontSize: i === 0 ? 13 : 18 } }))),
    { x: M + 0.3, y: CONTENT_Y + 0.8, w: lw - 0.6, colW: [3.9, 2.5], border: { type: "solid", pt: 0.75, color: HEX.line }, fill: { color: HEX.card }, rowH: 0.6, margin: 0.08, valign: "middle" });
  s.addText("Offense max, defense min.  V(goal) = 1, V(turnover) = 0", { x: M + 0.3, y: CONTENT_Y + 3.7, w: lw - 0.6, h: 0.8, fontSize: 18, color: HEX.ink2, margin: 0, valign: "middle", isTextBox: true });
  const rx = M + lw + GAP, rw = W - M - rx, sh = (CONTENT_H - GAP) / 2;
  S.stat(s, RESULTS.stat1, RESULTS.stat1Label, rx, CONTENT_Y, rw, sh, HEX.blue);
  S.stat(s, RESULTS.stat2, RESULTS.stat2Label, rx, CONTENT_Y + sh + GAP, rw, sh, HEX.coral);

  // 9 Four coaches
  s = content(pres, "Four coaches", 8);
  const q = cols(4, Y, 2.8);
  block(s, ...q[0], "SOLVED", "Calculator", "Solved by value iteration", { labelColor: HEX.blue, headSize: 24 });
  block(s, ...q[1], "DESIGNED", "Dominator", "Real 3-person set", { headSize: 24 });
  block(s, ...q[2], "GENERATED", "Claude", "ASCII field only", { headSize: 24 });
  block(s, ...q[3], "BASELINE", "Scripted", "Throw if ≥ 65%", { labelColor: HEX.gray, headSize: 24 });

  // 10 Evaluation
  s = content(pres, "Evaluation", 9);
  const e = cols(4, Y, 2.6);
  block(s, ...e[0], "1", "Calibrate", "Match UFA stats", { headSize: 24 });
  block(s, ...e[1], "2", "Round robin", "Points / possession", { headSize: 24 });
  block(s, ...e[2], "3", "Predict?", "Solved vs real", { headSize: 24 });
  block(s, ...e[3], "4", "Memory", "Does Claude learn?", { headSize: 24 });

  await pres.writeFile({ fileName: process.argv[2] });
  await applyTheme(process.argv[2], S.THEME);
  console.log("wrote", process.argv[2]);
})();
