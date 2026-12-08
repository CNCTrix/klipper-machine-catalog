#!/usr/bin/env node
// Turn Klipper's shipped printer configs (config/printer-*.cfg) into catalog records.
//
//   node tools/extract-klipper-configs.mjs --dir <klipper config dir> --commit <sha> [--out printers]
//
// Only what the source states is recorded. A config without position_max on all
// three axes is skipped rather than given an invented build volume.

import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const args = new Map();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i], process.argv[i + 1]);
const dir = args.get('--dir');
const commit = args.get('--commit');
const out = args.get('--out') || 'printers';
if (!dir || !commit) {
  console.error('usage: extract-klipper-configs.mjs --dir <config dir> --commit <sha> [--out printers]');
  process.exit(2);
}

const MAKERS = {
  adimlab: 'ADIMLab',
  alfawise: 'Alfawise',
  alunar: 'Alunar',
  anet: 'Anet',
  anycubic: 'Anycubic',
  artillery: 'Artillery',
  biqu: 'BIQU',
  bq: 'BQ',
  creality: 'Creality',
  elegoo: 'Elegoo',
  eryone: 'Eryone',
  flashforge: 'FlashForge',
  flsun: 'Flsun',
  fokoos: 'Fokoos',
  geeetech: 'Geeetech',
  hiper: 'Hiper',
  kingroon: 'Kingroon',
  labists: 'Labists',
  longer: 'Longer',
  lulzbot: 'LulzBot',
  monoprice: 'Monoprice',
  prusa: 'Prusa',
  qidi: 'QIDI',
  seemecnc: 'SeeMeCNC',
  micromake: 'Micromake',
  velleman: 'Velleman',
  sovol: 'Sovol',
  tdr: 'TDR',
  tevo: 'Tevo',
  tronxy: 'Tronxy',
  twotrees: 'Two Trees',
  ultimaker: 'Ultimaker',
  wanhao: 'Wanhao',
  wincrea: 'Wincrea',
  xyzprinting: 'XYZprinting',
  zygote: 'Zygote',
};

// Short letter-plus-number tokens are model codes (v2, s1, a8, cr10, d1).
const MODEL_CODE = /^[a-z]{1,2}\d+(?:\.\d+)?$/i;
// A word with a trailing number reads better split: ender3 -> Ender 3.
const WORD_NUMBER = /^([a-z]{3,})(\d+)$/i;

function title(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function modelName(tokens) {
  return tokens
    .map((t) => {
      if (MODEL_CODE.test(t)) return t.toUpperCase();
      const split = t.match(WORD_NUMBER);
      if (split) return `${title(split[1])} ${split[2]}`;
      return title(t);
    })
    .join(' ');
}

function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

function parseCfg(text) {
  const sections = new Map();
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    const header = line.match(/^\[(.+)\]$/);
    if (header) {
      current = header[1].trim();
      if (!sections.has(current)) sections.set(current, new Map());
      continue;
    }
    if (!current) continue;
    const colon = line.indexOf(':');
    if (colon < 0) continue;
    const key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).replace(/\s+#.*$/, '').trim();
    if (value && !sections.get(current).has(key)) sections.get(current).set(key, value);
  }
  return sections;
}

function findTmc(sections, stepper) {
  for (const [name, body] of sections) {
    if (/^tmc\d+/.test(name) && name.endsWith(stepper)) return body;
  }
  return null;
}

function motor(sections, name) {
  const body = sections.get(name);
  if (!body) return null;
  const step = body.get('step_pin');
  const dirPin = body.get('dir_pin');
  if (!step || !dirPin) return null;
  const entry = { stepper: step, dir: dirPin };
  const enable = body.get('enable_pin');
  if (enable) entry.enable = enable;
  const tmc = findTmc(sections, name);
  if (tmc && tmc.get('uart_pin')) entry.uart_pin = tmc.get('uart_pin');
  return entry;
}

function number(value) {
  if (value === undefined) return null;
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

function mcuFrom(header) {
  // Klipper's headers name the chip in prose: "compiled for the STM32F103",
  // "select the STM32F103", "compiled for the AVR atmega2560".
  const chip = header.match(/(STM32[A-Z]\d{3}[A-Z]*|atmega\d+|ATmega\d+)/i);
  if (!chip) return 'unknown';
  const raw = chip[1];
  if (/^atmega/i.test(raw)) return `ATmega${raw.replace(/^atmega/i, '')}`;
  return raw.toUpperCase();
}

function flashFrom(header) {
  if (/SD card/i.test(header)) return 'sd';
  if (/\bdfu\b/i.test(header)) return 'dfu';
  return 'unknown';
}

const files = readdirSync(dir).filter((f) => /^printer-.*\.cfg$/.test(f)).sort();
mkdirSync(out, { recursive: true });

const written = [];
const skipped = [];

for (const file of files) {
  const text = readFileSync(join(dir, file), 'utf8');
  const sections = parseCfg(text);
  const name = file.replace(/^printer-/, '').replace(/\.cfg$/, '');
  const parts = name.split('-');
  const year = /^\d{4}$/.test(parts.at(-1)) ? parts.pop() : null;
  const kinematics = sections.get('printer')?.get('kinematics') || 'cartesian';

  const x = motor(sections, 'stepper_x');
  const y = motor(sections, 'stepper_y');
  const towers = ['stepper_a', 'stepper_b', 'stepper_c'].map((s) => motor(sections, s)).filter(Boolean);
  const zList = ['stepper_z', 'stepper_z1', 'stepper_z2', 'stepper_z3']
    .map((s) => motor(sections, s))
    .filter(Boolean);

  const volume = {
    x: number(sections.get('stepper_x')?.get('position_max')),
    y: number(sections.get('stepper_y')?.get('position_max')),
    z: number(sections.get('stepper_z')?.get('position_max')),
  };

  if (!volume.x || !volume.y || !volume.z) {
    skipped.push(`${file}: no position_max on all axes`);
    continue;
  }
  if (!x || !y) {
    skipped.push(`${file}: no X/Y stepper pins`);
    continue;
  }

  const pins = { x_motors: [x], y_motors: [y] };
  if (zList.length) pins.z_motors = zList;
  if (towers.length) pins.tower_motors = towers;

  const endstops = {};
  for (const [axis, section] of [
    ['x', 'stepper_x'],
    ['y', 'stepper_y'],
    ['z', 'stepper_z'],
  ]) {
    const pin = sections.get(section)?.get('endstop_pin');
    if (pin) endstops[axis] = pin;
  }
  if (Object.keys(endstops).length) pins.endstops = endstops;

  const bed = sections.get('heater_bed');
  if (bed) {
    if (bed.get('heater_pin')) {
      const heater = { pin: bed.get('heater_pin') };
      const maxPower = number(bed.get('max_power'));
      if (maxPower !== null) heater.max_power = maxPower;
      pins.bed_heater = heater;
    }
    if (bed.get('sensor_pin') && bed.get('sensor_type')) {
      pins.bed_thermistor = { pin: bed.get('sensor_pin'), sensor_type: bed.get('sensor_type') };
    }
  }

  const fans = [];
  for (const [section, body] of sections) {
    if (!/^controller_fan\b/.test(section)) continue;
    for (const [key, value] of body) if (/^pin$/i.test(key)) fans.push(String(value));
  }
  if (fans.length) pins.controller_fans = fans;

  const mcuLine = text.split(/\r?\n/).filter((l) => /^#/.test(l.trim())).slice(0, 25).join(' ');
  const record = {
    id: slug(name),
    maker: MAKERS[parts[0].toLowerCase()] || title(parts[0]),
    model: modelName(parts.slice(1)) + (year ? ` (${year})` : ''),
    kinematics,
    xy_motors: 2,
    z_motors: zList.length,
    build_volume_mm: volume,
    klipper_status: 'stock-board-capable',
    revisions: [
      {
        id: 'stock',
        label: 'stock mainboard',
        mainboard: {
          id: 'stock-mainboard',
          mcu: mcuFrom(mcuLine),
          flash: flashFrom(mcuLine),
          notes: "The stock board as shipped; the Klipper configuration states the firmware target.",
        },
        pins,
        pin_map_source: {
          url: `https://github.com/klipper3d/klipper/blob/${commit}/config/${file}`,
          note: "Klipper's shipped configuration for this printer.",
        },
      },
    ],
    provenance: {
      verified_by: null,
      verified_on: null,
      method: `generated by tools/extract-klipper-configs.mjs from Klipper's shipped configuration at commit ${commit}; build volume from position_max. Not checked on hardware.`,
      sources: [
        `https://github.com/klipper3d/klipper/tree/${commit}/config`,
        `https://github.com/klipper3d/klipper/blob/${commit}/config/${file}`,
      ],
    },
    notes:
      'Klipper ships this config, so the stock board is flashable, but the machine ships with the vendor firmware.',
  };

  writeFileSync(join(out, `${record.id}.json`), `${JSON.stringify(record, null, 2)}\n`);
  written.push(record.id);
}

console.log(`wrote ${written.length} records to ${out}/`);
for (const line of skipped) console.log(`skipped ${line}`);
process.exit(0);
