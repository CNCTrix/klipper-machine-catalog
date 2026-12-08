# CoreXY Klipper Machine Catalog — Record Spec

**Status:** draft, with the three open questions now decided (see [Decisions](#decisions)).
Nothing in `corexy-klipper-config-gen` or `yudx-klipper` reads this format yet.

## Purpose

One record per prebuilt printer, describing the machine **as shipped**, so a
conversion (YUDX or any other modification) knows what is actually under the hood
instead of guessing.

The record answers one question: *can this machine run Klipper, and on which pins?*

## Scope

- **Kinematics:** anything Klipper supports — cartesian, CoreXY, CoreXZ, hybrid,
  delta, deltesian, polar.
- **Manufacturers:** any. Kit vendors and retail brands alike.
- **Machines:** prebuilt printers only.
- **Out of scope:** custom builds assembled from chosen parts. Those belong to a
  generator, which plans a machine rather than describing one that exists.

## The one rule

The record describes the machine **as it shipped**, because that is what someone is
converting. Anything a modification replaces is not catalog data.

## Layout: record and revision

A record is split in two, because a printer is not one machine across its
production run:

- **Record level** — the facts that identify the machine and its geometry:
  `id`, `maker`, `model`, `kinematics`, `drive`, `gantry`, `build_volume_mm`,
  `z_motors`, `klipper_status`, `provenance`, `notes`.
- **Revision level** — everything electrical, because a mid-production board swap is
  exactly what invalidates a pin map: `mainboard`, `pins`, `pin_map_source`.

A revision may override `build_volume_mm` when the volume really changed.

## Record fields

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string (slug) | yes | Stable, e.g. `voron-24`. Never reused. |
| `maker` | string | yes | Project or vendor name. |
| `model` | string | yes | Marketing name as printed on the machine. |
| `kinematics` | enum | yes | The Klipper kinematics value: `cartesian`, `corexy`, `corexz`, `hybrid_corexy`, `hybrid_corexz`, `delta`, `deltesian`, `polar`, `rotary_delta`, `winch`. |
| `xy_motors` | integer | yes | Steppers driving X and Y, or a delta's towers: 2 for a bedslinger or an AB CoreXY, 3 for a delta, 4 for AWD. |
| `z_motion` | enum | no | `bed`, `gantry` or `toolhead`. Absent when the source does not say. |
| `bed_moves` | enum | no | `none` or `y`; a bedslinger moves the bed in Y. Absent when the source does not say. |
| `extruders` | integer | no | 1–4. |
| `build_volume_mm` | object | yes | `{ "x": n, "y": n, "z": n }` — usable volume, not frame size. |
| `z_motors` | integer | yes | 2, 3 or 4. |
| `klipper_status` | enum | yes | Four values, defined below. |
| `revisions` | array | yes, ≥1 | See below. Each carries its own board and pins. |
| `provenance` | object | yes | Who checked it, when, how. |
| `notes` | string | no | Anything a reviewer needs that the fields do not say. |

## Revision fields

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | yes | Revision label, or `"unknown"` when the shipped board is not known. |
| `label` | string | no | Human label, e.g. `REV B`. |
| `notes` | string | no | What changed at this revision. |
| `build_volume_mm` | object | no | Override only when the volume differs. |
| `mainboard` | object | yes when `pins` present | `{ id, revision, mcu, flash, notes }`. |
| `pins` | object | no | Only the pins that survive a modification. Absent means "not documented yet". |
| `pin_map_source` | object | yes when `pins` present | `{ url, note }` — where the pin map came from. |

```json
{ "id": "r2", "label": "REV B", "notes": "Board changed from X to Y at this revision." }
```

## `mainboard`

```json
{
  "id": "example-board",
  "revision": "1.1",
  "mcu": "STM32F446",
  "flash": "sd",
  "notes": "Bootloader present from the factory."
}
```

`flash` is one of `sd`, `dfu`, `stlink`, `serial-bootloader`, `can-bootloader`,
`vendor-installed` (the machine ships with Klipper and the owner never flashes it)
or `unknown`. It answers "how does the owner get Klipper onto this board", which is
the step that stops most people.

## `klipper_status`

| Value | Meaning |
|---|---|
| `open` | Vendor ships open firmware or publishes the design; Klipper on the stock board is normal. |
| `stock-board-capable` | Proprietary firmware, but the stock mainboard is flashable and its pins are documented. |
| `needs-board-swap` | The stock board cannot run Klipper; a replacement board is required. Name known swaps in `notes`. |
| `locked` | The ecosystem will not run Klipper at all. Record it anyway — "this one cannot be done" is the answer someone needs before buying. |

`klipper_status` sits on the record, not the revision: a board swap changes the
pins, not whether the machine can run Klipper at all. When it differs per revision,
say so in that revision's `notes`.

## Pins that survive a YUDX modification

YUDX replaces the toolhead and adds a Hydra plus an optional toolhead board, so
toolhead electronics are **not** catalog data. What the machine side still needs:

| Group | Contents |
|---|---|
| `x_motors` / `y_motors` | stepper, dir, enable when the vendor config sets one, and the driver's `uart_pin` or four SPI pins (1 entry each for AB, 2 for AWD) |
| `z_motors` | same shape, one entry per Z motor |
| `endstops` | x, y, and z (or the probe used for Z) |
| `bed_heater` | pin, plus `max_power` when it is known to differ from 1.0 |
| `bed_thermistor` | pin and Klipper `sensor_type` |
| `controller_fans` | pins for the board and frame fans |

Deliberately absent: hotend heater, hotend thermistor, part-cooling fan, extruder
stepper, probe/toolhead board pins. The Hydra and the toolhead board own those.

The schema ties the geometry to the kinematics: a `corexy` record declares 2 or 4 XY
motors, a `cartesian` record exactly 2, and a `delta` record 0 Z motors with the
toolhead carrying Z. It cannot compare the length of `pins.z_motors` with the
record's `z_motors`, because JSON Schema has no way to equate a sibling's value with
an array length — a consumer using Z pins must check that itself.

## Provenance

```json
{
  "verified_by": "CNCTrix",
  "verified_on": "2026-12-08",
  "method": "pin map read from vendor Marlin source; board revision from the silkscreen",
  "sources": ["https://example.com/vendor-marlin/pins.h"]
}
```

- `verified_by` / `verified_on` may be `null`, which marks the record **unverified**.
  An unverified record still informs a buyer; it must not be used to generate a
  config.
- `sources` must include the pin-map origin, not a forum summary of it.
- No record may claim behaviour on hardware — a pin map is read from documentation
  or the board, never inferred from a successful compile.

## Deliberately excluded

- **Bed wattage, PSU sizing, mains-or-DC.** Those are build-planning values. An
  existing machine already has a bed and a supply; a conversion needs the heater
  pin, the thermistor type and `max_power`.
- **Changer fit / dock suitability.** Redundant: kinematics, drive and gantry style
  already answer whether a frame is in scope for a tool changer.
- **Toolhead-side wiring.** Replaced by the modification.

## Example record

[`schema/example.json`](../schema/example.json) is a fixture that must validate
against [`schema/catalog.schema.json`](../schema/catalog.schema.json). Its values are
placeholders — illustrative shape only, not a claim about any printer.

```json
{
  "id": "example-corexy-350",
  "maker": "Example",
  "model": "CoreXY 350",
  "kinematics": "corexy",
  "drive": "ab",
  "gantry": "flying",
  "build_volume_mm": { "x": 350, "y": 350, "z": 330 },
  "z_motors": 4,
  "klipper_status": "stock-board-capable",
  "revisions": [
    {
      "id": "r1",
      "label": "REV A",
      "mainboard": { "id": "example-board", "revision": "1.0", "mcu": "STM32F407", "flash": "dfu", "notes": "" },
      "pins": {
        "x_motors": [{ "stepper": "PA0", "dir": "PA1", "enable": "PA2", "uart_pin": "PA3" }],
        "y_motors": [{ "stepper": "PB0", "dir": "PB1", "enable": "PB2", "uart_pin": "PB3" }],
        "z_motors": [{ "stepper": "PC0", "dir": "PC1", "enable": "PC2", "uart_pin": "PC4" }],
        "endstops": { "x": "PD0", "y": "PD1", "z": "PD2" },
        "bed_heater": { "pin": "PA8", "max_power": 1.0 },
        "bed_thermistor": { "pin": "PC5", "sensor_type": "EPCOS 100K B57560G104F" },
        "controller_fans": ["PB8"]
      },
      "pin_map_source": { "url": "https://example.com/pins.h", "note": "vendor Marlin source, pins.h" }
    }
  ],
  "provenance": { "verified_by": null, "verified_on": null, "method": "", "sources": [] },
  "notes": "Example only."
}
```

## Consumption

Consumers take a **pinned snapshot**, not a branch: upgrading is a deliberate commit
in the consuming repository, with its CI run against that snapshot. A record with no
`pins` or with `verified_by: null` may be shown to a user but must never be turned
into a config automatically.

## Decisions

1. **Board and pins live on the revision.** A production board swap invalidates a pin
   map, so a record-level board would be false for whichever revision the owner has.
   Identity and geometry stay on the record; a revision may override the geometry.
2. **A record may be published with no pins.** Board plus `klipper_status` already
   answers "can this run Klipper", which is the question someone asks before buying.
   The guarantee is on the consumer side: no pins, or `verified_by: null`, never
   generates a config.
3. **The schema comes before the first record.** Records-first would let whatever
   they happen to contain become the format by accident. [`schema/catalog.schema.json`](../schema/catalog.schema.json)
   is v0, revised once against the first three records (below). It uses patterns
   rather than `format` keywords, so a plain AJV install validates it without a
   formats plugin.

## What the first three records changed

The first records — Voron 2.4 350, Voron Trident 350, Sovol SV08, all transcribed
from the manufacturer's published configuration — forced three corrections:

- **`enable` became optional on a motor.** Both Voron configs omit `enable_pin` on one
  Z driver; an absent enable means shared or always-enabled, and inventing a value
  would have been a guess.
- **`uart` became `uart_pin`, a single string.** A TMC2209 is controlled by one UART
  pin; the earlier two-element pair matched no real board.
- **`flash` gained `vendor-installed` and `unknown`.** A machine that ships with
  Klipper is never flashed, and an undocumented board must be recordable as such
  rather than forced into an invented method.

A rule the records also settled: where a vendor config leaves a value commented out
as a build-time choice — the Voron bed `heater_pin` and `sensor_type` — the field is
absent and `notes` says why. Absent is not the same as unknown.
