# Progress — corexy-klipper-catalog

Agent rule: keep `PROGRESS.md` under 120 lines.

Published state: public repository, early. Three records; no repository consumes this
format yet.

## 2026-12-08 repository created

- Public, GPL-3.0, matching `corexy-klipper-config-gen` and `yudx-klipper`.
- `README.md`: scope, the four rules, what is deliberately excluded.
- `docs/SPEC.md`: the per-printer record spec.

## 2026-12-08 the three open questions decided

1. **Board and pins live on the revision.** A production board swap invalidates a pin
   map, so a record-level board would be false for the owner's revision. Identity and
   geometry stay on the record; a revision may override `build_volume_mm`.
   `klipper_status` stays on the record: a swap changes pins, not feasibility.
2. **A record may be published with no pins**, and `verified_by: null` is legal. The
   guarantee is on the consumer: no pins, or unverified, never generates a config.
3. **The schema comes before the first record**, so the format is decided once.

## 2026-12-08 first three records

All transcribed from the manufacturer's published Klipper configuration, pinned to a
commit. None checked on hardware, so every record has `verified_by: null`.

- `printers/voron-24-350.json` — CoreXY, flying gantry, 4 Z, `open`. Source:
  `VoronDesign/Voron-2` Octopus config at `a8b8ec9`. Volume 350x350x330 from
  `docs.vorondesign.com/hardware.html`.
- `printers/voron-trident-350.json` — CoreXY, fixed gantry, 3 Z, `open`. Source:
  `VoronDesign/Voron-Trident` Octopus config at `e54b10b`. Volume 350x350x250 from the
  repository's stated recommended sizes.
- `printers/sovol-sv08.json` — CoreXY, flying gantry, 4 Z, 350x350x345, `open`.
  Source: `Sovol3d/SV08` shipped `printer.cfg` backup at `6696cfe`. X and Y home on
  TMC2209 virtual endstops; two STM32F103 boards (main and `extra_mcu`); bed
  thermistor is the vendor's inline `my_thermistor` definition.

The records changed the schema three times:

- `enable` is optional on a motor: both Voron configs omit it on one Z driver, and
  inventing a value would be a guess.
- `uart` (a two-element pair) became `uart_pin` (one string): a TMC2209 has one UART
  pin, and the pair matched no real board.
- `flash` gained `vendor-installed` and `unknown`, so a machine that ships with
  Klipper and an undocumented board are both recordable honestly.

Settled rule: where a vendor config leaves a value commented out as a build-time
choice (the Voron bed `heater_pin`, `sensor_type`), the field is absent and `notes`
says why. Absent is not unknown.

## What exists

- `schema/catalog.schema.json` — JSON Schema draft 2020-12. Requires `mainboard` and
  `pin_map_source` when `pins` is present, confines `flash` and `klipper_status` to
  enums, rejects unknown properties, and enforces the XY motor count from `drive`.
- `schema/example.json` — placeholder fixture, must validate.
- `.github/workflows/validate.yml` — runs the same check on every push to `main`, on
  pull requests and on demand; actions pinned by SHA.
- Validation is `npx --yes ajv-cli@5 validate -s schema/catalog.schema.json -d
  schema/example.json -d "printers/*.json" --spec=draft2020`.

## Known gaps

- No consumer reads this format. Nothing is pinned into `yudx-klipper` or the
  generator.
- The schema can enforce the XY motor count but not that `pins.z_motors` has as many
  entries as the record's `z_motors`; a consumer must check that.
- No verification workflow beyond "transcribed from a pinned source", no issue
  template for new machines, no hardware checks of any record.
- Only three records, all Voron-family or a Voron derivative. No `locked` or
  `needs-board-swap` example exists yet, so those statuses are untested in practice.

## Next steps

1. Record a machine with `klipper_status` other than `open` so the other statuses have
   a worked example.
2. Add two consumer CoreXY machines with published pin maps.
3. Wire `yudx-klipper` to a pinned snapshot, with its CI validating the records it
   pins.
