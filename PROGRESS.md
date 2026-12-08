# Progress — corexy-klipper-catalog

Agent rule: keep `PROGRESS.md` under 120 lines.

Published state: public repository, specification only. No printer records yet, and
no repository consumes this format.

## 2026-12-08 repository created

- Public, GPL-3.0, matching `corexy-klipper-config-gen` and `yudx-klipper`.
- `README.md` states the scope, the four rules and what is deliberately excluded.
- `docs/SPEC.md` is the per-printer record spec: identity, kinematics/drive/gantry,
  build volume, Z motors, per-revision mainboard + MCU + flash method,
  `klipper_status`, the pins that survive a YUDX modification, provenance.

## 2026-12-08 the three open questions decided

1. **Board and pins live on the revision**, not the record. A production board swap
   invalidates a pin map, so a record-level board would be false for whichever
   revision the owner has. Identity and geometry stay on the record; a revision may
   override `build_volume_mm`. `klipper_status` stays on the record, because a board
   swap changes pins, not whether the machine can run Klipper.
2. **A record may be published with no pins**, and `verified_by: null` is legal. The
   guarantee belongs to the consumer: no pins, or an unverified record, may be shown
   but never turned into a config.
3. **The schema comes before the first record**, so the format is decided once
   instead of emerging from whatever the first records happen to contain.

## What exists

- `schema/catalog.schema.json` — JSON Schema draft 2020-12, v0. Requires
  `mainboard` and `pin_map_source` whenever `pins` is present
  (`dependentRequired`), confines `flash` and `klipper_status` to their enums,
  rejects unknown properties at every level, and enforces the XY motor count from
  `drive` (AB one of each, AWD two of each).
- `schema/example.json` — fixture with placeholder values, no real printer data.
- `format` keywords became patterns (URL scheme, `YYYY-MM-DD`) after strict AJV
  refused `format: "uri"` without the formats plugin — an unvalidated format is
  worse than none, since a validator that ignores it still reports success.
- Verified at authoring time, nothing runs it automatically yet:
  `npx --yes ajv-cli@5 validate -s schema/catalog.schema.json -d schema/example.json --spec=draft2020`
  passes, and ten negative fixtures fail as intended: pins without a mainboard, pins
  without a pin map source, an unknown `klipper_status`, a record-level
  `psu_watts`, three X motors, two X motors on an AB machine, one X motor on an AWD
  machine, `klipper_status` on a revision, `max_power` above 1, a source with no URL
  scheme, and a non-ISO date.

## Decisions

- The catalog describes a machine **as it shipped**; a modification's own parts are
  never catalog data.
- `klipper_status` has four values, including `locked`, so "this one cannot be done"
  is a publishable answer.
- Consumers will pin a snapshot rather than a branch.
- Deliberately excluded: bed wattage/PSU sizing, changer fit, toolhead-side wiring.
- GPL-3.0.
- Intended as shared, versioned data for every future repo, so consumers do not each
  grow their own printer facts.

## Known gaps

- No records yet. No verification workflow, no issue template, no CI: the schema
  and the fixture are checked by hand with the command above.
- The schema can enforce the XY motor count from `drive` but not that
  `pins.z_motors` has as many entries as the record's `z_motors`; a consumer using Z
  pins must check that itself. `docs/SPEC.md` says so.
- Nothing here has been exercised against real hardware, and no record may claim
  that it has.

## Next steps

1. Add the first records from frames already described elsewhere: the Voron 2.4 /
   Trident / Formbot class that `yudx-klipper` marks `prebuilt`, plus one or two
   consumer machines with genuinely published pin maps.
2. Revisit the schema after two or three real records; expect one revision of it.
3. Wire a consumer to a pinned snapshot, with CI validating the records it pins.
