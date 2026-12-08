# klipper-machine-catalog

**Status: early.** 101 records: 98 generated from Klipper's own shipped printer
configurations at a pinned commit, plus three hand-written (Voron 2.4 350, Voron
Trident 350, Sovol SV08). Nothing has been checked on hardware, and no CNCTrix
repository reads this format yet.

## What it is

One record per **prebuilt** printer — any manufacturer, any kinematics — describing
the machine **as it shipped**: geometry, board, whether Klipper can run on it, and
the pins that survive a modification, with a source for every one of them.

It answers one question: **can this machine run Klipper, and on which pins?**

## What it is not

A catalog of custom builds. If you are assembling a machine from chosen parts, that
is a generator's job ([`corexy-klipper-config-gen`](https://github.com/CNCTrix/corexy-klipper-config-gen)),
not a catalog of things that already exist.

## Scope

- Any kinematics Klipper supports: cartesian, CoreXY, CoreXZ, hybrid, delta,
  deltesian, polar.
- Any manufacturer, from kit vendors to retail brands.
- `klipper_status` says which of these are true: `open` (vendor ships open
  firmware), `stock-board-capable` (proprietary firmware, stock board flashable),
  `needs-board-swap`, `locked` (will not run Klipper at all).

## Rules

1. **The record describes the machine as shipped**, because that is what someone is
   converting. Anything a modification replaces is not catalog data.
2. **`unverified` is a valid answer.** A record with no pin map or no verifier still
   informs a buyer, and must never be used to generate a config.
3. **No record claims behaviour on hardware.** A pin map is read from a source, never
   inferred from a successful compile.
4. **Consumers pin a snapshot**, not a branch.

## Where the records come from

- **Generated** — `tools/extract-klipper-configs.mjs` reads the configs Klipper
  ships in `config/printer-*.cfg` and writes one record per machine. Every generated
  record names the commit it came from and says it was generated, not checked.
- **Hand-written** — records for machines whose vendor publishes a full Klipper
  config with a board and flash method worth naming (the Vorons, the Sovol SV08).

Regenerate the Klipper-derived set:

```sh
node tools/extract-klipper-configs.mjs \
  --dir <klipper>/config --commit <sha> --out printers
```

A config without `position_max` on all three axes is skipped rather than given an
invented build volume — that is why ten of Klipper's 108 configs (deltas and a few
older machines) have no record yet.

## Validation

Every record and the fixture are checked against the schema on each push
([`.github/workflows/validate.yml`](.github/workflows/validate.yml)). Locally:

```sh
npx --yes ajv-cli@5 validate -s schema/catalog.schema.json \
  -d schema/example.json -d "printers/*.json" --spec=draft2020
```

## Where things are

- [`printers/`](printers) — one JSON file per machine.
- [`schema/catalog.schema.json`](schema/catalog.schema.json) — JSON Schema draft
  2020-12.
- [`schema/example.json`](schema/example.json) — placeholder fixture, must validate.
- [`tools/`](tools) — the extractor.
- [`docs/SPEC.md`](docs/SPEC.md) — the record specification, the decisions behind
  it, and what the first records changed.

## Licence

GPL-3.0, matching the repositories this catalog is meant to feed.
