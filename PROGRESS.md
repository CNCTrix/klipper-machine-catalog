# Progress — corexy-klipper-catalog

Agent rule: keep `PROGRESS.md` under 120 lines.

Published state: public repository, specification only.

## 2026-12-08 repository created

- Created as a public, GPL-3.0 repository matching `corexy-klipper-config-gen` and
  `yudx-klipper`. No printer records exist yet and no repository consumes this one.
- `README.md` states the scope, the four rules and what is deliberately excluded.
- `docs/SPEC.md` is the agreed per-printer record spec: identity and production
  revision, kinematics/drive/gantry/build volume/Z motors, mainboard + MCU + flash
  method, `klipper_status`, the pins that survive a YUDX modification, provenance.
- The spec came out of trimming an earlier, larger field list. Removed on purpose:
  bed wattage and PSU sizing (build-planning values, not conversion data), changer
  fit (already answered by kinematics, drive and gantry), and toolhead-side wiring
  (the Hydra and toolhead board replace it).

## Decisions

- The catalog describes a machine **as it shipped**; a modification's own parts are
  never catalog data.
- `klipper_status` has four values, including `locked`, so "this one cannot be
  done" is a publishable answer.
- An unverified record is allowed (provenance `null`) but may never generate a
  config.
- Consumers will pin a snapshot rather than a branch.
- GPL-3.0 to match the two repositories this is meant to feed.

## Known gaps

- No JSON Schema yet; the spec is prose plus an example object.
- No records. No verification workflow, no issue template, no CI.
- Three open questions remain at the end of `docs/SPEC.md`: `mainboard` per record
  or per revision, whether a pin-less record is publishable, and whether the schema
  precedes the first record or is derived from a few.
- Nothing here has been exercised against real hardware, and no record may claim
  that it has.

## Next steps

1. Decide the three open questions in `docs/SPEC.md`.
2. Write the JSON Schema once they are settled.
3. Add the first records from frames already described elsewhere: the Voron 2.4 /
   Trident / Formbot class that `yudx-klipper` marks `prebuilt`, plus one or two
   consumer machines with genuinely published pin maps.
4. Only then wire a consumer to it, pinned, with a CI run against the snapshot.
