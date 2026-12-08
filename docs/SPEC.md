# CoreXY Klipper Machine Catalog — Record Spec

**Status:** draft for review. Nothing in `corexy-klipper-config-gen` or `yudx-klipper`
reads this format yet.

## Purpose

One record per prebuilt CoreXY / Monolith machine, describing the machine **as
shipped**, so a conversion (YUDX or any other modification) knows what is actually
under the hood instead of guessing.

The record answers one question: *can this machine run Klipper, and on which pins?*

## Scope

- **Kinematics:** CoreXY or Monolith only.
- **Drive:** AB (two XY motors) or AWD (four).
- **Gantry:** flying (bed fixed, gantry moves in Z) or fixed (bed moves in Z).
- **Machines:** prebuilt consumer printers and kits.
- **Out of scope:** Cartesian, CoreXZ, delta, and custom one-offs — those belong to
  the generator's layout presets, which plan a build rather than describe an
  existing one.

## The one rule

The record describes the machine **as it shipped**, because that is what someone is
converting. Anything a modification replaces is not catalog data.

## The record

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string (slug) | yes | Stable, e.g. `voron-24-r2`. Never reused. |
| `maker` | string | yes | Project or vendor name. |
| `model` | string | yes | Marketing name as printed on the machine. |
| `revisions` | array of revision | yes, ≥1 | Production revisions. Each may pin a different mainboard. |
| `kinematics` | enum | yes | `corexy` \| `monolith` |
| `drive` | enum | yes | `ab` \| `awd` |
| `gantry` | enum | yes | `flying` \| `fixed` |
| `build_volume_mm` | object | yes | `{ "x": n, "y": n, "z": n }` — usable volume, not frame size. |
| `z_motors` | integer | yes | 2, 3 or 4. |
| `mainboard` | object | yes | `{ id, revision, mcu, flash, notes }`. |
| `klipper_status` | enum | yes | Four values, defined below. |
| `pins` | object | no | Only the pins that survive the modification. Absent means "not documented yet". |
| `pin_map_source` | object | when `pins` present | `{ url, note }` — where the pin map came from. |
| `provenance` | object | yes | Who checked it, when, how. |
| `notes` | string | no | Anything a reviewer needs that the fields do not say. |

### `revisions[]`

```json
{ "id": "r2", "label": "REV B", "notes": "Board changed from X to Y at this revision." }
```

A revision is required because vendors swap boards mid-production. If the shipped
board is unknown, record the revision as `"unknown"` with a note, and leave `pins`
out.

### `mainboard`

```json
{
  "id": "example-board",
  "revision": "1.1",
  "mcu": "STM32F446",
  "flash": "sd",
  "notes": "Bootloader present from the factory."
}
```

`flash` is one of `sd`, `dfu`, `stlink`, `serial-bootloader`, `can-bootloader`. It
answers "how does the owner get Klipper onto this board", which is the step that
stops most people.

### `klipper_status`

| Value | Meaning |
|---|---|
| `open` | Vendor ships open firmware or publishes the design; Klipper on the stock board is normal. |
| `stock-board-capable` | Proprietary firmware, but the stock mainboard is flashable and its pins are documented. |
| `needs-board-swap` | The stock board cannot run Klipper; a replacement board is required. Name known swaps in `notes`. |
| `locked` | The ecosystem will not run Klipper at all. Record it anyway — "this one cannot be done" is the answer someone needs before buying. |

## Pins that survive a YUDX modification

YUDX replaces the toolhead and adds a Hydra plus an optional toolhead board, so
toolhead electronics are **not** catalog data. What the machine side still needs:

| Group | Contents |
|---|---|
| `x_motors` / `y_motors` | stepper, dir, enable, and the UART/SPI pair for the driver (2 entries each for AB, 4 for AWD) |
| `z_motors` | same shape, one entry per Z motor |
| `endstops` | x, y, and z (or the probe used for Z) |
| `bed_heater` | pin, plus `max_power` when it is known to differ from 1.0 |
| `bed_thermistor` | pin and Klipper `sensor_type` |
| `controller_fans` | pins for the board and frame fans |

Deliberately absent: hotend heater, hotend thermistor, part-cooling fan, extruder
stepper, probe/toolhead board pins. The Hydra and the toolhead board own those.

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

Placeholder values — illustrative shape only, not a claim about any printer.

```json
{
  "id": "example-corexy-350",
  "maker": "Example",
  "model": "CoreXY 350",
  "revisions": [{ "id": "unknown", "label": "unknown", "notes": "Board varies; verify before generating." }],
  "kinematics": "corexy",
  "drive": "ab",
  "gantry": "flying",
  "build_volume_mm": { "x": 350, "y": 350, "z": 330 },
  "z_motors": 4,
  "mainboard": { "id": "example-board", "revision": "1.0", "mcu": "STM32F407", "flash": "dfu", "notes": "" },
  "klipper_status": "stock-board-capable",
  "pins": {
    "x_motors": [{ "stepper": "PA0", "dir": "PA1", "enable": "PA2", "uart": ["PA3", "PA4"] }],
    "y_motors": [{ "stepper": "PB0", "dir": "PB1", "enable": "PB2", "uart": ["PB3", "PB4"] }],
    "z_motors": [{ "stepper": "PC0", "dir": "PC1", "enable": "PC2", "uart": ["PC3", "PC4"] }],
    "endstops": { "x": "PD0", "y": "PD1", "z": "PD2" },
    "bed_heater": { "pin": "PA8", "max_power": 1.0 },
    "bed_thermistor": { "pin": "PC5", "sensor_type": "EPCOS 100K B57560G104F" },
    "controller_fans": ["PB8"]
  },
  "pin_map_source": { "url": "https://example.com/pins.h", "note": "vendor Marlin source, pins.h" },
  "provenance": { "verified_by": null, "verified_on": null, "method": "", "sources": [] },
  "notes": "Example only."
}
```

## Consumption

Consumers take a **pinned snapshot**, not a branch: upgrading is a deliberate commit
in the consuming repository, with its CI run against that snapshot. A record with no
`pins` or with `verified_by: null` may be shown to a user but must never be turned
into a config automatically.

## Open points

1. Whether `mainboard` belongs per record or per revision (a revision that swaps the
   board needs its own).
2. Whether a record without pins should be publishable at all, or held back until a
   pin map exists.
3. Whether the JSON Schema is written before the first record or derived from the
   first few.
