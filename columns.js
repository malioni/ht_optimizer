// Column definitions for the results table: names, groups, formatting and sorting.
// Loaded by index.html as a plain script, and by tests/test_columns.js through require().
(function (root) {
  const GROUPS = ["Ratings", "Player", "Skills", "Training", "Team & league",
                  "Last match", "Notes & updates", "Other"];

  // CSV header -> [label, group, type]. To rename a column, edit its label here.
  // Types: number, text, long (wrapping text), flag (Yes/No), date, injury,
  // level (a number where -1 means unknown).
  const CSV_COLUMNS = {
    PlayerID: ["Player ID", "Player", "number"],
    FirstName: ["First name", "Player", "text"],
    NickName: ["Nickname", "Player", "text"],
    LastName: ["Last name", "Player", "text"],
    Age: ["Age (years)", "Player", "number"],
    AgeDays: ["Age (days)", "Player", "number"],
    TSI: ["TSI", "Player", "number"],
    Salary: ["Salary", "Player", "number"],
    SalaryAbroad: ["Salary abroad", "Player", "number"],
    InjuryLevel: ["Injury", "Player", "injury"],
    Cards: ["Cards", "Player", "number"],
    TransferListed: ["Transfer listed", "Player", "flag"],
    IsNationalTeam: ["In national team", "Player", "flag"],
    WasNationalTeam: ["Former national team", "Player", "flag"],
    Agreeability: ["Agreeability", "Player", "number"],
    Aggressiveness: ["Aggressiveness", "Player", "number"],
    Honesty: ["Honesty", "Player", "number"],
    Loyalty: ["Loyalty", "Player", "number"],
    Experience: ["Experience", "Player", "number"],
    Leadership: ["Leadership", "Player", "number"],
    SpecialtyName: ["Specialty (letter)", "Player", "text"],
    PlayerForm: ["Form", "Player", "number"],
    PlayerCategoryID: ["Category ID", "Player", "number"],
    PlayerCategoryName: ["Category", "Player", "text"],

    StaminaSkill: ["Stamina", "Skills", "number"],
    KeeperSkill: ["Goalkeeping", "Skills", "number"],
    DefenderSkill: ["Defending", "Skills", "number"],
    PlaymakerSkill: ["Playmaking", "Skills", "number"],
    WingerSkill: ["Winger", "Skills", "number"],
    PassingSkill: ["Passing", "Skills", "number"],
    ScorerSkill: ["Scoring", "Skills", "number"],
    SetPiecesSkill: ["Set pieces", "Skills", "number"],

    EtalonID: ["EtalonID", "Training", "number"],
    EtalonName: ["EtalonName", "Training", "text"],
    Potential: ["Potential", "Training", "number"],
    DiffTraining: ["Training difference", "Training", "number"],
    TrainingType: ["Training type ID", "Training", "level"],
    TrainingName: ["Training", "Training", "text"],
    TrainingType_Last: ["Previous training type ID", "Training", "level"],
    StaminaTrainingPart_Last: ["Previous stamina training %", "Training", "level"],
    TrainingLevel: ["Training intensity %", "Training", "level"],
    NewTrainingLevel: ["New training intensity %", "Training", "level"],
    TrainingLevel_Last: ["Previous training intensity %", "Training", "level"],
    TrainerSkill: ["Player's own coach skill", "Training", "level"],
    TeamTrainerSkill: ["Coach skill", "Training", "level"],
    TeamTrainerLeadership: ["Coach leadership", "Training", "level"],
    AssistantTrainerLevels: ["Assistant coach levels", "Training", "level"],
    FormCoachLevels: ["Form coach levels", "Training", "level"],
    MedicLevels: ["Medic levels", "Training", "level"],

    OwningUserID: ["Owner ID", "Team & league", "number"],
    OwningTeamID: ["Team ID", "Team & league", "number"],
    IsAbroad: ["Plays abroad", "Team & league", "flag"],
    NativeLeagueID: ["Native league ID", "Team & league", "number"],
    OwningLeagueID: ["League ID", "Team & league", "number"],
    OwningLeagueName: ["League", "Team & league", "text"],

    MatchID: ["Match ID", "Last match", "number"],
    PositionCode: ["Position code", "Last match", "number"],
    MatchTime: ["Minutes played", "Last match", "number"],
    Rating: ["Minute 0 Rating", "Last match", "number"],
    RatingEndOfGame: ["Minute 90 Rating", "Last match", "number"],

    Updated: ["Last updated", "Notes & updates", "date"],
    UpdatedSkills: ["Skills updated", "Notes & updates", "date"],
    OwnerNotes: ["Owner notes", "Notes & updates", "long"],
    LastScoutNote: ["Last scout note", "Notes & updates", "long"],
  };

  // Already offered in a more useful form by the "spec" and "stamina" columns below.
  const COVERED = new Set(["Specialty", "StaminaTrainingPart"]);

  // Shown by default, in table order.
  const DEFAULT_CSV = ["PlayerForm", "Experience"];
  const DEFAULT_CSV_AFTER_SPEC = ["TrainingName"];
  const DEFAULT_CSV_AFTER_STAMINA = ["TeamTrainerSkill", "AssistantTrainerLevels"];

  const NUMERIC_TYPES = new Set(["number", "level", "rating", "age"]);

  /** Parse a plain number, allowing a decimal comma; null when it is not one. */
  function parseNumber(text) {
    const s = String(text ?? "").trim();
    return /^-?\d+([.,]\d+)?$/.test(s) ? Number(s.replace(",", ".")) : null;
  }

  /** Sortable number for the date formats exports use; null when unrecognised. */
  function parseDate(text) {
    const s = String(text ?? "").trim();
    const m = /^(\d+)([./-])(\d+)\2(\d+)(?:,?\s+(\d+):(\d+)(?::(\d+))?\s*([AP]M)?)?/i.exec(s);
    if (!m) return null;
    const [a, b, c] = [m[1], m[3], m[4]].map(Number);
    let year = c, month = b, day = a;           // 30.7.2026, 30/7/2026 19:22
    if (m[1].length === 4) [year, day] = [a, c]; // 2026-07-30
    else if (m[8]) [month, day] = [a, b];        // 7/30/2026 7:22 PM
    let hour = Number(m[5] ?? 0);
    if (m[8]) hour = hour % 12 + (m[8].toUpperCase() === "PM" ? 12 : 0);
    return Date.UTC(year, month - 1, day, hour, Number(m[6] ?? 0), Number(m[7] ?? 0));
  }

  function spacedName(header) {
    return header.replace(/_/g, " ")
      .replace(/([a-z\d])([A-Z])/g, "$1 $2")
      .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2");
  }

  function makeColumn(key, label, group, type, value, extra) {
    return { key, label, group, type, value, numeric: NUMERIC_TYPES.has(type),
             isDefault: false, ...extra };
  }

  function csvColumn(header, rows, isDefault) {
    const value = row => row.raw[header] ?? "";
    let [label, group, type] = Object.hasOwn(CSV_COLUMNS, header)
      ? CSV_COLUMNS[header] : [spacedName(header), "Other", null];
    if (!type) {
      const filled = rows.map(value).filter(v => v !== "");
      type = filled.length && filled.every(v => parseNumber(v) !== null) ? "number" : "text";
    }
    return makeColumn("csv:" + header, label, group, type, value, { isDefault });
  }

  /** All columns available for a ranking result, in table order. */
  function buildColumns(result) {
    const rows = result.rows;
    const headers = rows.length ? Object.keys(rows[0].raw) : [];
    const shown = { isDefault: true };
    const defaults = names =>
      names.filter(h => headers.includes(h)).map(h => csvColumn(h, rows, true));
    const used = new Set([...COVERED, ...DEFAULT_CSV, ...DEFAULT_CSV_AFTER_SPEC,
                          ...DEFAULT_CSV_AFTER_STAMINA]);
    return [
      makeColumn("rank", "Rank", "Ratings", "number", r => r.rank, shown),
      makeColumn("name", "Player", "Player", "text", r => r.name, shown),
      makeColumn("age", "Age", "Player", "age", r => r.age, shown),
      ...defaults(DEFAULT_CSV),
      makeColumn("spec", "Specialty", "Player", "text", r => r.spec, shown),
      ...defaults(DEFAULT_CSV_AFTER_SPEC),
      makeColumn("stamina", "Stamina training %", "Training", "level", r => r.stamina, shown),
      ...defaults(DEFAULT_CSV_AFTER_STAMINA),
      ...headers.filter(h => !used.has(h)).map(h => csvColumn(h, rows, false)),
      ...result.labels.map(label => makeColumn(
        "order:" + label, label, "Ratings", "rating", r => r.totals[label],
        { isDefault: true, order: label })),
      makeColumn("avg", "Average", "Ratings", "rating", r => r.avg, shown),
      makeColumn("best", "Best order", "Ratings", "text", r => r.best, shown),
    ];
  }

  function isVisible(column, choices) {
    return typeof choices[column.key] === "boolean" ? choices[column.key] : column.isDefault;
  }

  function format(column, row, ratingDecimals) {
    const value = column.value(row);
    const text = String(value ?? "").trim();
    if (column.type === "rating") return value.toFixed(ratingDecimals);
    if (column.type === "flag") return { 0: "No", 1: "Yes" }[text] ?? text;
    const number = parseNumber(text);
    if (column.type === "injury") return { "-1": "None", 0: "Bruised" }[number] ?? text;
    if (column.type === "level" && number !== null && number < 0) return "";
    if ((column.type === "number" || column.type === "level") && number !== null) {
      return String(number);
    }
    return text;
  }

  /** Cell text for the table; "" when there is no value. */
  const displayText = (column, row) => format(column, row, 3);
  /** Cell text for the downloaded CSV; "" when there is no value. */
  const exportText = (column, row) => format(column, row, 4);

  function sortValue(column, row) {
    const value = column.value(row);
    switch (column.type) {
      case "rating": return value;
      case "age": {
        const [years, days] = String(value).split(".").map(n => parseInt(n, 10));
        return Number.isNaN(years) ? null : years * 112 + (days || 0);
      }
      case "date": return parseDate(value);
      case "level": case "number": case "injury": case "flag": {
        const number = parseNumber(value);
        return column.type === "level" && number < 0 ? null : number;
      }
      default: return String(value ?? "").trim() || null;
    }
  }

  /** Sorted copy of the rows. "Best order" means the overall ranking; blanks go last. */
  function sortRows(rows, column, asc) {
    const sorted = [...rows];
    if (!column || column.key === "best") return asc ? sorted.reverse() : sorted;
    return sorted.sort((a, b) => {
      const va = sortValue(column, a);
      const vb = sortValue(column, b);
      if (va === null || vb === null) return (va === null) - (vb === null);
      const cmp = typeof va === "string" ? va.localeCompare(vb) : va - vb;
      return asc ? cmp : -cmp;
    });
  }

  const api = { GROUPS, CSV_COLUMNS, buildColumns, isVisible, displayText, exportText, sortRows };
  if (typeof module !== "undefined") module.exports = api;
  else root.HTColumns = api;
})(globalThis);
