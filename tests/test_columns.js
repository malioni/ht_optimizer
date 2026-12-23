// Run with: node --test tests/test_columns.js
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../columns.js");

const row = (rank, raw = {}, extra = {}) => ({
  rank, name: "P" + rank, age: "20.5", spec: "", stamina: null,
  totals: { normal: 10 - rank }, avg: 10 - rank, best: "normal", raw, ...extra,
});
const build = rows => C.buildColumns({ labels: ["normal"], rows });
const find = (rows, key) => build(rows).find(c => c.key === key);
const ranks = (rows, key, asc) => C.sortRows(rows, find(rows, key), asc).map(r => r.rank);

test("defaults keep the original columns and order", () => {
  const rows = [row(1, {
    PlayerID: "1", Experience: "4", Specialty: "2", PlayerForm: "7", TSI: "5",
    StaminaTrainingPart: "10", TrainingName: "Defending", TeamTrainerSkill: "7",
    AssistantTrainerLevels: "10",
  })];
  const cols = build(rows);
  assert.deepEqual(cols.filter(c => C.isVisible(c, {})).map(c => c.label), [
    "Rank", "Player", "Age", "Form", "Experience", "Specialty", "Training",
    "Stamina training %", "Coach skill", "Assistant coach levels",
    "normal", "Average", "Best order"]);
  assert.ok(cols.some(c => c.key === "csv:TSI"));
  assert.equal(new Set(cols.map(c => c.key)).size, cols.length);
});

test("choices override defaults both ways", () => {
  const col = find([row(1, { TSI: "5" })], "csv:TSI");
  assert.equal(C.isVisible(col, {}), false);
  assert.equal(C.isVisible(col, { "csv:TSI": true }), true);
  assert.equal(C.isVisible(find([row(1)], "rank"), { rank: false }), false);
});

test("user-chosen names", () => {
  const label = h => C.CSV_COLUMNS[h][0];
  assert.equal(label("EtalonID"), "EtalonID");
  assert.equal(label("EtalonName"), "EtalonName");
  assert.equal(label("Rating"), "Minute 0 Rating");
  assert.equal(label("RatingEndOfGame"), "Minute 90 Rating");
});

test("labels are unique and groups are known", () => {
  const defs = Object.values(C.CSV_COLUMNS);
  assert.equal(new Set(defs.map(d => d[0])).size, defs.length);
  for (const d of defs) assert.ok(C.GROUPS.includes(d[1]), d[0]);
});

test("unknown CSV columns get a spaced name and a detected type", () => {
  const rows = [row(1, { NewFancyTSIValue: "10", constructor: "x" }),
                row(2, { NewFancyTSIValue: "9", constructor: "" })];
  const col = find(rows, "csv:NewFancyTSIValue");
  assert.equal(col.label, "New Fancy TSI Value");
  assert.equal(col.group, "Other");
  assert.equal(col.type, "number");
  assert.equal(find(rows, "csv:constructor").type, "text");
});

test("value formatting", () => {
  const show = (header, value) => {
    const rows = [row(1, { [header]: value })];
    return C.displayText(find(rows, "csv:" + header), rows[0]);
  };
  assert.equal(show("DefenderSkill", "13,3299"), "13.3299");
  assert.equal(show("DefenderSkill", "4.0000"), "4");
  assert.equal(show("IsAbroad", "1"), "Yes");
  assert.equal(show("IsAbroad", "0"), "No");
  assert.equal(show("MedicLevels", "-1"), "");
  assert.equal(show("DiffTraining", "-1.00"), "-1");
  assert.equal(show("InjuryLevel", "-1"), "None");
  assert.equal(show("InjuryLevel", "0"), "Bruised");
  assert.equal(show("InjuryLevel", "2"), "2");
  assert.equal(show("Salary", ""), "");
});

test("ratings use 3 decimals on screen and 4 in the download", () => {
  const rows = [row(1, {}, { avg: 1.23456 })];
  assert.equal(C.displayText(find(rows, "avg"), rows[0]), "1.235");
  assert.equal(C.exportText(find(rows, "avg"), rows[0]), "1.2346");
});

test("numbers sort numerically with blanks last both ways", () => {
  const rows = [row(1, { TSI: "900" }), row(2, { TSI: "" }), row(3, { TSI: "10000" })];
  assert.deepEqual(ranks(rows, "csv:TSI", true), [1, 3, 2]);
  assert.deepEqual(ranks(rows, "csv:TSI", false), [3, 1, 2]);
});

test("dates sort chronologically in US and European formats", () => {
  const dated = values => values.map((v, i) => row(i + 1, { Updated: v }));
  assert.deepEqual(ranks(dated(["12/7/2024 8:16:35 PM", "7/7/2026 12:30:01 AM",
    "7/7/2026 11:00:00 AM", "", "5/16/2026 2:39:12 PM"]), "csv:Updated", true), [1, 5, 2, 3, 4]);
  assert.deepEqual(ranks(dated(["01.08.2026 10:00:00", "30.07.2026 19:22:33"]),
    "csv:Updated", true), [2, 1]);
});

test("age sorts by days, not as a decimal", () => {
  const rows = [row(1, {}, { age: "20.9" }), row(2, {}, { age: "20.77" })];
  assert.deepEqual(ranks(rows, "age", false), [2, 1]);
});

test("best order sorts by overall ranking", () => {
  const rows = [row(1), row(2)];
  assert.deepEqual(ranks(rows, "best", false), [1, 2]);
  assert.deepEqual(ranks(rows, "best", true), [2, 1]);
});

test("empty result still builds columns", () => {
  assert.ok(build([]).length > 0);
});
