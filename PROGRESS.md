# Progress — klipper machine catalog

Agent rule: keep `PROGRESS.md` under 200 lines.

Published state: public repository, early. 101 records; no repository consumes the
format yet.

## 2026-12-08 repository created

- Public, GPL-3.0, matching `corexy-klipper-config-gen` and `yudx-klipper`.
- `README.md`: scope, the four rules, what is deliberately excluded.
- `docs/SPEC.md`: the per-printer record spec.

## 2026-12-08 the three open questions decided

1. **Board and pins live on the revision**, because a production board swap
   invalidates a pin map. Identity and geometry stay on the record; a revision may
   override `build_volume_mm`. `klipper_status` stays on the record.
2. **A record may be published with no pins**, and `verified_by: null` is legal. The
   guarantee is on the consumer: no pins, or unverified, never generates a config.
3. **The schema comes before the first record**, so the format is decided once.

## 2026-12-08 scope widened: any prebuilt printer, any manufacturer

The catalog is not CoreXY-only. Custom builds stay out (the generator covers them);
everything that can be bought, flashed and run under Klipper is in.

- **98 records generated** from Klipper's own shipped `config/printer-*.cfg` set at
  commit `f7e0207`, via `tools/extract-klipper-configs.mjs`. The script is committed
  and re-runnable; each record names its source URL and says it was generated, not
  checked.
- **3 records hand-written** from vendor configs: Voron 2.4 350 (`a8b8ec9`), Voron
  Trident 350 (`e54b10b`), Sovol SV08 (`6696cfe`).
- **10 of 108 Klipper configs skipped**: no `position_max` on all three axes, mostly
  deltas (Kossel, Rostock, Flsun Q5/QQS, Micromake D1, Monoprice Mini Delta). A
  build volume is not invented for them; they need a delta-specific volume rule.

Schema generalised for the wider scope:

- `kinematics` is the Klipper value: cartesian, corexy, corexz, hybrid_corexy,
  hybrid_corexz, delta, deltesian, polar, rotary_delta, winch.
- `drive`/`gantry` replaced by `xy_motors` (2 for a bedslinger or AB CoreXY, 3 for a
  delta, 4 for AWD), with optional `z_motion` (`bed`/`gantry`/`toolhead`),
  `bed_moves` (`none`/`y`) and `extruders`.
- `pins.tower_motors` for delta towers, `endstops` gained `a`/`b`/`c`.
- `allOf` rules: corexy declares 2 or 4 XY motors, cartesian exactly 2, delta 0 Z
  motors with Z on the toolhead.

## 2026-12-08 renamed

The repository was `corexy-klipper-catalog`. With cartesian, delta and other
kinematics in scope that name was a lie, so it became `klipper-machine-catalog`.
GitHub redirects the old URL; `AGENTS.md`, the schema `$id` and the local backup
note were updated to match.

## What exists

- `printers/` — 101 records. `schema/catalog.schema.json` — draft 2020-12.
  `schema/example.json` — placeholder fixture. `tools/extract-klipper-configs.mjs`.
- `.github/workflows/validate.yml` — validates the fixture and every record on push,
  pull request and on demand; actions pinned by SHA.
- Checks run at authoring time: all 101 records plus the fixture validate, ids are
  unique, and 14 negative fixtures are refused (missing board, missing source,
  unknown status, record-level `psu_watts`, wrong motor counts, `klipper_status` on a
  revision, `max_power` above 1, sourceless URL, bad date, bad `flash`, toolhead pin,
  numeric `enable`).

## Known gaps

- Generated records carry `mainboard.mcu: "unknown"` where the config header does not
  name the chip, and `id: "stock-mainboard"` for the board itself.
- Build volume for generated records is `position_max` (maximum travel), not the
  manufacturer's marketing figure.
- No `locked` or `needs-board-swap` record exists yet, so those statuses have no
  worked example.
- Deltas and a few older machines have no record (see above).
- No consumer reads this format; nothing is pinned into `yudx-klipper` or the
  generator. No verification workflow, no issue template, no hardware checks.

## Next steps

1. A delta volume rule, so the ten skipped machines can be recorded.
2. A `locked` record (a vendor ecosystem that will not run Klipper) and a
   `needs-board-swap` record, so those statuses have examples.
3. Wire `yudx-klipper` to a pinned snapshot, with its CI validating what it pins.

## 2026-12-08 rule scope

- `AGENTS.md` now states that the shared rules cover every CNCTrix repository,
  present and future; the canonical copy is `AGENTS-TEMPLATE.md` in
  `CNCTrix/CNCTrix`, and a repo may add rules but never weaken them.
