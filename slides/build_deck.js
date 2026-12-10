// Rebuilds the Nov 20 deck (nov20_original.pptx) in the presentation_style template.
// Run: NODE_PATH=<dir with pptxgenjs> PPTX_SKILL=<pptx skill dir> node build_deck.js final_deck.pptx
const path = require("path");
const os = require("os");
const pptxgen = require("pptxgenjs");
const S = require(path.join(os.homedir(), "Code/Always/presentation_style/lab_style.js"));
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");
const NOTES = require("./notes.json");
const A = (f) => path.join(__dirname, "assets", f);

const { HEX, W, M, GAP, CONTENT_Y, CONTENT_H } = S;
const FOOT = "EEL4930 · Comparing Coaching Policies in 3v3 Ultimate";

// Small grey label, bold heading, then body text, all inside one card.
function block(s, x, y, w, h, label, head, body, opts = {}) {
  S.card(s, x, y, w, h, opts);
  let cy = y + 0.25;
  if (label) { S.caption(s, label, x + 0.3, cy, w - 0.6, 0.3, { bold: true, color: opts.labelColor ?? HEX.muted, fontSize: 11 }); cy += 0.35; }
  if (head) { s.addText(head, { x: x + 0.3, y: cy, w: w - 0.6, h: 0.5, fontSize: opts.headSize ?? 24, bold: true, color: HEX.ink, margin: 0, valign: "top", isTextBox: true }); cy += opts.headH ?? 0.75; }
  if (body) s.addText(body, { x: x + 0.3, y: cy, w: w - 0.6, h: y + h - cy - 0.2, fontSize: opts.bodySize ?? 18, color: HEX.ink2, margin: 0, valign: "top", isTextBox: true, paraSpaceAfter: 6 });
}
function cols(n, y = CONTENT_Y, h = CONTENT_H) {
  const w = (W - 2 * M - (n - 1) * GAP) / n;
  return [...Array(n)].map((_, i) => [M + i * (w + GAP), y, w, h]);
}
function content(pres, title, sub, i) {
  const s = pres.addSlide({ masterName: "Content" });
  s.addText(title, { placeholder: "title" });
  if (sub) S.caption(s, sub, M, 1.05, W - 2 * M, 0.35, { fontSize: 16, color: HEX.ink2 });
  if (NOTES[i]) s.addNotes(NOTES[i]);
  return s;
}

(async () => {
  const pres = new pptxgen();
  S.setup(pres, { title: "Comparing Coaching Policies in 3v3 Ultimate", footer: FOOT });

  // 1 Title
  let s = pres.addSlide({ masterName: "Title" });
  s.addText("Comparing Coaching Policies in 3v3 Ultimate", { placeholder: "title" });
  s.addText("From abstraction-based synthesis to LLMs\nHarrison Chojnowski · William Le · EEL4930 Formal Methods", { placeholder: "body" });
  s.addNotes(NOTES[0]);

  // 2 Motivation
  s = content(pres, "Motivation", "Optimality only applies to the simple model", 1);
  const m = cols(3, CONTENT_Y + 0.4, 3.6);
  block(s, ...m[0], "REAL GAME", "Too big to solve", "Six players on a 10 × 20 grid, with a chance of a drop or interception on every throw.");
  block(s, ...m[1], "ABSTRACT MODEL", "Solved exactly", "Shrink the game to a model small enough to solve, then carry the strategy back.");
  block(s, ...m[2], "BACK IN THE REAL GAME", "What does it cost?", "The guarantee covers only the model. Real play depends on what the model left out.", { labelColor: HEX.coral });

  // 3 Problem statement
  s = content(pres, "Problem statement", "Will a “fuzzy” optimal coach beat an LLM or a human-made algorithm?", 2);
  const p = cols(3, CONTENT_Y + 0.2, 3.4);
  block(s, ...p[0], "SOLVED", "Calculator", "Exact on a blurry game.\nSolves a simplified version of the game exactly, then acts on that solution.", { labelColor: HEX.blue });
  block(s, ...p[1], "DESIGNED", "Dominator", "Only as good as its reads.\nA real Ultimate playbook: readable rules from expert play, no guarantees.");
  block(s, ...p[2], "GENERATED", "LLM coach", "Sees everything, reasons alone.\nClaude sees the exact field, but has no solver and no odds.");
  S.card(s, M, CONTENT_Y + CONTENT_H - 0.95, W - 2 * M, 0.95, { fill: HEX.white });
  s.addText([{ text: "Question: ", options: { bold: true, color: HEX.coral } }, { text: "head to head under identical rules, how do they rank, and does the Calculator’s abstract value predict real points?", options: { color: HEX.ink } }],
    { x: M, y: CONTENT_Y + CONTENT_H - 0.85, w: W - 2 * M, h: 0.75, fontSize: 18, margin: 0, valign: "middle", isTextBox: true });

  // 4 The game
  s = content(pres, "Problem statement: the game", "3v3 Ultimate as a turn-based grid game", 3);
  S.card(s, M, CONTENT_Y, 3.0, CONTENT_H);
  s.addImage({ path: A("field.png"), x: M + 0.25, y: CONTENT_Y + 0.2, w: 2.5, h: 5.0 });
  S.caption(s, "Coral: offense, ringed holds the disc\nNavy: defense · Dashed: a pass", M + 0.2, CONTENT_Y + 5.22, 2.6, 0.4, { fontSize: 10, align: "center" });
  const gx = M + 3.0 + GAP, gw = W - M - gx;
  const rules = [["FIELD", "10 × 20 grid, 5-yard squares"], ["TURNS", "Alternate, like chess"], ["THROWER", "Can’t run; must throw within 3 turns"],
                 ["DEFENSE", "Man-to-man, one square a turn"], ["SCORE", "Catch in the end zone; games to 10"]];
  const rw = (gw - 4 * 0.2) / 5;
  rules.forEach(([l, t], i) => block(s, gx + i * (rw + 0.2), CONTENT_Y, rw, 1.9, l, null, t, { bodySize: 16 }));
  block(s, gx, CONTENT_Y + 1.9 + GAP, gw, CONTENT_H - 1.9 - GAP, "FORMALLY", "A two-player, zero-sum, turn-based stochastic game",
    "State: all six positions, who holds the disc, throws left, side to move (~10¹³).\nActions: each player’s step, plus throw or hold.\nTransitions: the catch model.", { labelColor: HEX.blue, bodySize: 16 });

  // 5 Challenges
  s = content(pres, "Technical challenges", null, 4);
  const c = cols(3, CONTENT_Y, 4.2);
  block(s, ...c[0], "STATE EXPLOSION", "~10¹³ positions", "Abstraction is forced, and it hides where defenders are.\n\nSo: solve a 182,250-state abstraction, and measure what it loses.");
  block(s, ...c[1], "A FAIR PLAYBOOK", "Real sets ≠ grid moves", "Throws go to players, not open space, and everyone moves one square a turn.\n\nLimitation: a simplified real set, with its thresholds tuned so it plays close to the real thing.");
  block(s, ...c[2], "LLM COST", "One call per decision", "Slow runs mean fewer games and wider error bars.\n\nLimitation: these models are costly for long-running tasks. We will evaluate cheap and expensive models.");

  // 6 Game model
  s = content(pres, "Proposed method: game model", "Catch odds = distance × pressure × lane", 5);
  const g = cols(3, CONTENT_Y + 0.2, 3.4);
  block(s, ...g[0], "DISTANCE", "97% at 10 yd, 58% at 60", "Curve fit to 84,099 throws from the 2025 UFA season.", { headSize: 20 });
  block(s, ...g[1], "PRESSURE", "Closer and in front hurts more", "Each defender within 3 squares of the receiver cuts the odds, more when closer and more when in front.", { headSize: 20 });
  block(s, ...g[2], "LANE + KNOB", "One knob scales pressure", "Defenders in the throwing lane add a little risk. We tune the knob so play matches real stats.", { headSize: 20 });
  S.caption(s, "Turnovers: a miss from distance is a drop; a miss from pressure is an interception by that defender.", M, CONTENT_Y + 4.0, W - 2 * M, 0.5, { fontSize: 16, valign: "middle" });

  // 7 Calculator
  s = content(pres, "Proposed method: the Calculator", "Solve the abstraction, play the real game", 6);
  S.card(s, M, CONTENT_Y, 4.9, CONTENT_H);
  s.addImage({ path: A("field_real.png"), x: M + 0.35, y: CONTENT_Y + 0.35, w: 1.75, h: 3.5 });
  s.addImage({ path: A("arrow.png"), x: M + 2.25, y: CONTENT_Y + 1.95, w: 0.39, h: 0.19 });
  s.addImage({ path: A("field_abstract.png"), x: M + 2.8, y: CONTENT_Y + 0.35, w: 1.75, h: 3.5 });
  S.caption(s, "~10¹³ POSITIONS", M + 0.2, CONTENT_Y + 4.0, 2.1, 0.3, { bold: true, align: "center", fontSize: 11 });
  S.caption(s, "182,250 STATES", M + 2.65, CONTENT_Y + 4.0, 2.1, 0.3, { bold: true, align: "center", fontSize: 11, color: HEX.blue });
  S.caption(s, "15³ × 3² × 3 × 2", M + 2.65, CONTENT_Y + 4.3, 2.1, 0.3, { align: "center", fontSize: 11 });
  const sx = M + 4.9 + GAP, sw = W - M - sx;
  const steps = [["Abstract", "Each attacker’s zone (3 lanes × 5 depths) plus each receiver’s nearest-defender label: close in front, close behind, or far"],
                 ["Simulate", "From sampled real positions, try every action and record where it lands: sparse transition matrices"],
                 ["Solve", "Max-min value iteration, γ = 0.97: converges in 416 iterations, about 6 minutes"],
                 ["Play", "Pick the real move with the best exact catch odds + solved value of what follows"]];
  steps.forEach(([h, d], i) => {
    const y = CONTENT_Y + i * 1.0;
    s.addText(String(i + 1), { x: sx, y: y + 0.05, w: 0.5, h: 0.5, shape: "ellipse", fill: { color: HEX.blue }, color: HEX.white, bold: true, fontSize: 16, align: "center", valign: "middle", margin: 0 });
    s.addText(h, { x: sx + 0.7, y, w: sw - 0.7, h: 0.35, fontSize: 18, bold: true, color: HEX.ink, margin: 0, isTextBox: true });
    S.caption(s, d, sx + 0.7, y + 0.38, sw - 0.7, 0.55, { fontSize: 13 });
  });
  s.addText([{ text: "Blind spot: ", options: { bold: true } }, { text: "exact defender positions" }],
    { x: sx, y: CONTENT_Y + 4.3, w: sw, h: 0.6, shape: "roundRect", rectRadius: 0.12, fill: { color: HEX.coral }, color: HEX.white, fontSize: 18, margin: [0, 15, 0, 15], valign: "middle" });

  // 8 Solving
  s = content(pres, "Proposed method: solving the abstract game", "Max-min value iteration, the method Shapley (1953) introduced for stochastic games", 7);
  const lw = 4.6;
  S.card(s, M, CONTENT_Y, lw, CONTENT_H);
  S.caption(s, "THE ABSTRACT GAME", M + 0.3, CONTENT_Y + 0.25, lw - 0.6, 0.3, { bold: true, color: HEX.muted, fontSize: 11 });
  [["States", "182,250, offense or defense to move"], ["Offense", "300 actions"], ["Defense", "1,372 actions"], ["P̂(s′ | s, a)", "Estimated by simulation"], ["Discount", "γ = 0.97"]]
    .forEach(([k, v], i) => {
      const y = CONTENT_Y + 0.7 + i * 0.85;
      s.addText(k, { x: M + 0.3, y, w: 1.5, h: 0.6, fontSize: 15, bold: true, color: HEX.ink, margin: 0, valign: "middle", isTextBox: true });
      s.addText(v, { x: M + 1.9, y, w: lw - 2.2, h: 0.6, fontSize: 15, color: HEX.ink2, margin: 0, valign: "middle", isTextBox: true });
    });
  const rx = M + lw + GAP, rw2 = W - M - rx;
  S.card(s, rx, CONTENT_Y, rw2, 2.9);
  S.caption(s, "BELLMAN UPDATE · VALUE TO THE TEAM WITH THE DISC", rx + 0.3, CONTENT_Y + 0.25, rw2 - 0.6, 0.3, { bold: true, color: HEX.blue, fontSize: 11 });
  s.addText("Offense to move: V(s) = maxₐ Σ P̂(s′ | s, a) · U(s′)\nDefense to move: V(s) = minₐ Σ P̂(s′ | s, a) · U(s′)\nU(s′) = V(s′), or on a score 1 − γ·V(pull), or on a turnover −γ·V(pickup)",
    { x: rx + 0.3, y: CONTENT_Y + 0.7, w: rw2 - 0.6, h: 2.0, fontSize: 17, color: HEX.ink, margin: 0, valign: "top", isTextBox: true, paraSpaceAfter: 10 });
  block(s, rx, CONTENT_Y + 2.9 + GAP, rw2, CONTENT_H - 2.9 - GAP, null, "Repeat until max |Vₖ₊₁(s) − Vₖ(s)| < 10⁻⁷: 416 iterations",
    "Turn-based, so each state is a plain max or min: no mixed strategies or linear programs. The update is a γ-contraction, so it converges to a unique value.", { headSize: 17, headH: 0.55 });

  // 9 Four coaches
  s = content(pres, "Proposed method: four coaches", null, 8);
  const q = cols(4, CONTENT_Y + 0.4, 3.6);
  block(s, ...q[0], "SOLVED", "Calculator", "Plays the move the solved abstraction values most.", { labelColor: HEX.blue, headH: 1.0 });
  block(s, ...q[1], "DESIGNED", "Dominator", "A real 3-person play: one teammate stays behind as a safe outlet, one goes deep. Look deep first, else reset.", { headH: 1.0 });
  block(s, ...q[2], "GENERATED", "LLM coach (Claude)", "Sees an ASCII field, score and legal moves only.", { headH: 1.0 });
  block(s, ...q[3], "BASELINE", "Scripted", "Cut forward; throw if catch ≥ 65%, else hold.", { labelColor: HEX.gray, headH: 1.0 });

  // 10 Evaluation
  s = content(pres, "Evaluation plan", "Make the simulator realistic, then measure every coach and the abstraction itself", 9);
  const e = cols(4, CONTENT_Y, 3.3);
  block(s, ...e[0], "1 · CALIBRATE", "Tune pressure knob P", "Pick P so self-play matches the 2025 UFA:\nCompletion 93% vs 94%\nReceivers score 55% vs 54%\nTurnovers/point 0.58 vs 0.82\nPasses/goal 5.8 vs 8.3", { headSize: 16, headH: 0.45, bodySize: 12 });
  block(s, ...e[1], "2 · PLAY", "Every coach vs every coach", "Metric: points per possession.", { headSize: 16, headH: 0.75, bodySize: 13 });
  block(s, ...e[2], "3 · DOES IT PREDICT?", "Abstract value vs real points", "The Calculator’s solved table predicts points from each position. Compare that with what actually happens.", { headSize: 16, headH: 0.75, bodySize: 13 });
  block(s, ...e[3], "4 · MEMORY TEST", "Does Claude learn?", "Claude vs the Calculator, 10 games to 10 per memory setup: per decision, per game, across games.", { headSize: 16, headH: 0.45, bodySize: 13 });
  block(s, M, CONTENT_Y + 3.3 + GAP, W - 2 * M, CONTENT_H - 3.3 - GAP, "HYPOTHESES", null,
    "With memory across games, Claude’s points per possession climb from game 1 to game 10.\nCalculator and Dominator finish roughly even; each covers the other’s blind spots.\nScripted finishes last, but not by much.", { labelColor: HEX.coral, bodySize: 15 });

  await pres.writeFile({ fileName: process.argv[2] });
  await applyTheme(process.argv[2], S.THEME);
  console.log("wrote", process.argv[2]);
})();
