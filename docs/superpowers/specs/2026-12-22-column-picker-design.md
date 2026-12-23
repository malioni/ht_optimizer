# Column picker for the web UI

**Goal:** the user chooses which columns the results table shows, from every
field in the CSV export plus the calculated ratings, under readable names.

## Behaviour
- A "Columns" panel above the results has grouped checkboxes and "Reset to default".
  Changes apply immediately, without re-ranking.
- Defaults are the columns shown before this feature. Choices persist in `localStorage`
  as overrides of the defaults, so columns added later get their own default.
- Hiding an order's rating does not affect the ranking; "Orders considered" does that.
- "Download CSV" exports the visible columns only.
- Unrecognised CSV columns are offered under "Other" with an auto-spaced name.
- Flags show Yes/No. `-1` shows as "—" only in training and staff columns, where it means
  unknown; `DiffTraining` can be genuinely negative. Injury `-1` is "None", `0` is "Bruised".
- Every column sorts, dates included; blanks always sort last.
- `EtalonID` / `EtalonName` keep their CSV names (user decision).
  `Rating` / `RatingEndOfGame` are "Minute 0 Rating" / "Minute 90 Rating" (user decision).

## Approaches
1. **Chosen:** Python passes every CSV field through as `raw`; one table in `columns.js`
   holds names, groups and value types.
2. Extend the hardcoded per-column code: several edits for each new column.
3. Parse the CSV a second time in JavaScript: two parsers that could disagree.

## Build steps
1. `rank_players.parse_players` adds `raw` to each player (tests in `tests/test_rank_players.py`).
2. `columns.js`: definitions, formatting, sorting, visibility (tests in `tests/test_columns.js`).
3. `index.html`: picker, table and download all driven by the column list.
4. Check in a browser with a real export.
