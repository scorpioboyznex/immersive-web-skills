#!/usr/bin/env node
/**
 * validate-skills.mjs — zero-dependency validator for skills/*\/SKILL.md
 *
 * Checks (errors fail CI, warnings do not unless --strict):
 *   - skills/ exists and contains at least one skill folder
 *   - every skill folder has a SKILL.md with YAML frontmatter
 *   - frontmatter has `name` and `description`
 *   - name is kebab-case, <= 64 chars, and matches its folder
 *     (a leading numeric prefix on the folder, e.g. 01-art-direction,
 *      may be omitted from the name: name: art-direction)
 *   - description is 10..1024 chars and says when to use the skill
 *   - no emoji anywhere in SKILL.md (emoji are not UI icons here)
 *   - no placeholder text (TODO / TBD / lorem ipsum / XXX)
 *   - body is non-empty and starts with a heading
 *   - duplicate skill names across folders
 *
 * Usage: node scripts/validate-skills.mjs [--strict] [skillsDir]
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const skillsDir = resolve(args.find((a) => !a.startsWith('--')) ?? 'skills');

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

// Emoji ranges (pictographs, dingbats, flags, variation selectors, ZWJ seqs).
const EMOJI =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F1E6}-\u{1F1FF}]/u;
const PLACEHOLDER = /\b(TODO|TBD|FIXME|lorem ipsum|XXX)\b/i;
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Minimal frontmatter parser: flat `key: value` pairs, quoted or folded. */
function parseFrontmatter(text) {
  if (!text.startsWith('---')) return null;
  const end = text.indexOf('\n---', 3);
  if (end === -1) return null;
  const block = text.slice(3, end);
  const body = text.slice(end + 4).replace(/^\r?\n/, '');
  const data = {};
  let currentKey = null;
  for (const rawLine of block.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/, '');
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const match = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (match && !/^\s/.test(line)) {
      currentKey = match[1];
      data[currentKey] = match[2].trim();
    } else if (currentKey && /^\s+/.test(line)) {
      // Continuation line of a folded/block scalar.
      data[currentKey] = `${data[currentKey]} ${line.trim()}`.trim();
    }
  }
  for (const key of Object.keys(data)) {
    let value = data[key];
    if (value === '>' || value === '|' || value === '>-' || value === '|-') {
      value = '';
    }
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[key] = value.trim();
  }
  return { data, body };
}

if (!existsSync(skillsDir) || !statSync(skillsDir).isDirectory()) {
  console.error(`ERROR skills directory not found: ${skillsDir}`);
  process.exit(1);
}

const folders = readdirSync(skillsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
  .map((entry) => entry.name)
  .sort();

if (folders.length === 0) {
  console.error(`ERROR no skill folders found in ${skillsDir}`);
  process.exit(1);
}

const seenNames = new Map();

for (const folder of folders) {
  const where = `skills/${folder}`;
  const skillPath = join(skillsDir, folder, 'SKILL.md');

  if (!existsSync(skillPath)) {
    err(where, 'missing SKILL.md');
    continue;
  }

  const text = readFileSync(skillPath, 'utf8');
  const parsed = parseFrontmatter(text);
  if (!parsed) {
    err(where, 'SKILL.md has no YAML frontmatter (--- ... ---)');
    continue;
  }
  const { data, body } = parsed;

  // name
  const name = data.name ?? '';
  if (!name) {
    err(where, 'frontmatter missing `name`');
  } else {
    if (!KEBAB.test(name)) {
      err(where, `name "${name}" is not kebab-case ([a-z0-9-])`);
    }
    if (name.length > 64) {
      err(where, `name is ${name.length} chars (max 64)`);
    }
    const folderBase = folder.replace(/^\d+-/, '');
    if (name !== folder && name !== folderBase) {
      err(
        where,
        `name "${name}" does not match folder "${folder}" ` +
          `(expected "${folder}" or "${folderBase}")`,
      );
    }
    if (seenNames.has(name)) {
      err(where, `duplicate skill name "${name}" (also in ${seenNames.get(name)})`);
    } else {
      seenNames.set(name, where);
    }
  }

  // description
  const description = data.description ?? '';
  if (!description) {
    err(where, 'frontmatter missing `description`');
  } else {
    if (description.length < 10) {
      err(where, `description too short (${description.length} chars, min 10)`);
    }
    if (description.length > 1024) {
      err(where, `description too long (${description.length} chars, max 1024)`);
    }
    if (!/\b(use when|use for|when to use|trigger)/i.test(description)) {
      warn(where, 'description does not say when to use the skill ("Use when ...")');
    }
  }

  // body
  if (!body.trim()) {
    err(where, 'SKILL.md body is empty');
  } else if (!/^#{1,6}\s/m.test(body)) {
    warn(where, 'body has no markdown heading');
  }
  if (body.trim().length > 0 && body.trim().length < 200) {
    warn(where, `body is very short (${body.trim().length} chars) — skill may be a stub`);
  }

  // content hygiene
  if (EMOJI.test(text)) {
    const line = text.split('\n').findIndex((l) => EMOJI.test(l)) + 1;
    err(where, `emoji found at line ${line} — emoji are not UI icons in this repo`);
  }
  const placeholder = text.match(PLACEHOLDER);
  if (placeholder) {
    warn(where, `placeholder text found: "${placeholder[0]}"`);
  }
  if (/\bGSAP\s+(is\s+)?(licensed\s+under\s+)?(the\s+)?MIT\b|\bGSAP\s*\(MIT\)/i.test(text)) {
    err(where, 'claims GSAP is MIT — GSAP uses its Standard License, not MIT');
  }
}

for (const message of warnings) console.log(`WARN  ${message}`);
for (const message of errors) console.log(`ERROR ${message}`);

const checked = folders.length;
if (errors.length > 0 || (strict && warnings.length > 0)) {
  console.log(
    `\nFAIL: ${errors.length} error(s), ${warnings.length} warning(s) ` +
      `across ${checked} skill folder(s)${strict ? ' (--strict)' : ''}`,
  );
  process.exit(1);
}
console.log(
  `\nOK: ${checked} skill(s) valid, ${warnings.length} warning(s) ` +
    `(${basename(skillsDir)}/)`,
);
