# corexy-klipper-catalog

**Status: early.** Three records exist, all transcribed from the manufacturer's own
published Klipper configuration: **Voron 2.4 (350)**, **Voron Trident (350)** and
**Sovol SV08**. None has been checked on hardware, and no CNCTrix repository reads
this format yet.

## What it is

One record per prebuilt CoreXY or Monolith printer, describing the machine **as it
shipped**: kinematics, drive, gantry style, build volume, Z motor count, mainboard,
MCU and flash method, whether Klipper can run on it, the pins that survive a
tool-changer modification, and where every one of those facts came from.

## Why it exists

[`corexy-klipper-config-gen`](https://github.com/CNCTrix/corexy-klipper-config-gen)
plans a machine from chosen parts.
[`yudx-klipper`](https://github.com/CNCTrix/yudx-klipper) converts a machine it is
given. Neither should have to guess what a retail printer actually ships with —
that guessing is where wrong pin maps and dead boards come from.

The catalog answers one question: **can this machine run Klipper, and on which pins?**

## Scope

- CoreXY or Monolith kinematics.
- AB (two XY motors) or AWD (four).
- Flying gantry (bed fixed, gantry moves in Z) or fixed gantry (bed moves in Z).
- Prebuilt consumer printers and kits.

Out of scope: Cartesian, CoreXZ, delta, and custom one-offs. Those belong to the
generator's layout presets, which plan a build rather than describe an existing one.

## Rules

1. **The record describes the machine as shipped**, because that is what someone is
   converting. Anything a modification replaces is not catalog data.
2. **`unverified` is a valid answer.** A record with no pin map or no verifier still
   informs a buyer, and must never be used to generate a config.
3. **No record claims behaviour on hardware.** A pin map is read from documentation
   or the board, never inferred from a successful compile.
4. **Consumers pin a snapshot**, not a branch: upgrading is a deliberate commit in
   the consuming repository.

## Deliberately excluded

- **Bed wattage, PSU sizing, mains-or-DC.** Build-planning values. A conversion
  needs the heater pin, the thermistor type and `max_power`.
- **Changer fit or dock suitability.** Already answered by kinematics, drive and
  gantry style.
- **Toolhead-side wiring.** Hotend heater and thermistor, part fan, extruder stepper
  and probe pins are replaced by the modification.

## Layout

A record splits into identity and geometry at the top, and everything electrical —
mainboard, pins, pin map source — on each **revision**, because a mid-production
board swap invalidates a pin map.

## Records

| Record | Kinematics | Gantry | Z motors | Klipper | Pins |
|---|---|---|---|---|---|
| [`voron-24-350`](printers/voron-24-350.json) | CoreXY | flying | 4 | `open` | motion, endstops, controller fan |
| [`voron-trident-350`](printers/voron-trident-350.json) | CoreXY | fixed | 3 | `open` | motion, endstops, bed heater, controller fan |
| [`sovol-sv08`](printers/sovol-sv08.json) | CoreXY | flying | 4 | `open` | complete, sensorless X/Y on TMC2209 endstops |

Every record and the fixture are validated against the schema on each push
([`.github/workflows/validate.yml`](.github/workflows/validate.yml)). Locally:

```sh
npx --yes ajv-cli@5 validate -s schema/catalog.schema.json \
  -d schema/example.json -d "printers/*.json" --spec=draft2020
```

A record says what its source says and nothing more: where a vendor config leaves a
pin as a build-time choice — the Voron bed heater, for instance — the field is absent
and the record explains why.

## Where things are

- [`printers/`](printers) — one JSON file per machine.
- [`docs/SPEC.md`](docs/SPEC.md) — the record specification, the three decisions that
  shaped it, and what the first records changed.
- [`schema/catalog.schema.json`](schema/catalog.schema.json) — JSON Schema draft
  2020-12 (v0).
- [`schema/example.json`](schema/example.json) — fixture with placeholder values,
  kept because it must validate.
- `PROGRESS.md` — current state, updated every session.

## Licence

GPL-3.0, matching the two repositories this catalog is meant to feed.
