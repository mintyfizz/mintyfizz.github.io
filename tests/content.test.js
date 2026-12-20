// Content integrity checks for the trilingual portfolio.
// Run with `npm test` (Node's built-in test runner, no extra dependencies).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CV, copy, featured, projects } from '../src/content.js';
import cases from '../src/cases/index.js';

const LANGS = ['en', 'fr', 'nl'];
const CATEGORIES = ['engineering', 'analytics', 'applications'];
const publicDir = fileURLToPath(new URL('../public', import.meta.url));

// Same shape check for every translation: keys, types and array lengths must match English.
function compareShape(reference, candidate, path, problems) {
  if (Array.isArray(reference)) {
    if (!Array.isArray(candidate)) return problems.push(`${path}: expected an array`);
    if (candidate.length !== reference.length) problems.push(`${path}: ${candidate.length} items, English has ${reference.length}`);
    reference.forEach((item, i) => i < candidate.length && compareShape(item, candidate[i], `${path}[${i}]`, problems));
  } else if (reference && typeof reference === 'object') {
    if (!candidate || typeof candidate !== 'object') return problems.push(`${path}: expected an object`);
    for (const key of Object.keys(reference)) {
      if (!(key in candidate)) problems.push(`${path}.${key}: missing`);
      else compareShape(reference[key], candidate[key], `${path}.${key}`, problems);
    }
    for (const key of Object.keys(candidate)) if (!(key in reference)) problems.push(`${path}.${key}: not in English`);
  } else if (typeof candidate !== typeof reference) {
    problems.push(`${path}: type ${typeof candidate}, English is ${typeof reference}`);
  } else if (typeof candidate === 'string' && !candidate.trim() && reference.trim()) {
    // Empty is only a problem when English has text (e.g. contactTitle[1] is optional everywhere).
    problems.push(`${path}: empty string, English has text`);
  }
}

// Walk a case study and flag any {en,fr,nl} object with a missing or empty language.
function findIncompleteTranslations(node, path, problems) {
  if (Array.isArray(node)) return node.forEach((item, i) => findIncompleteTranslations(item, `${path}[${i}]`, problems));
  if (!node || typeof node !== 'object') return;
  if ('en' in node) {
    for (const lang of LANGS) {
      if (typeof node[lang] !== 'string' || !node[lang].trim()) problems.push(`${path}.${lang}: missing or empty`);
    }
    return;
  }
  for (const [key, value] of Object.entries(node)) findIncompleteTranslations(value, `${path}.${key}`, problems);
}

test('site copy exists for every language', () => {
  assert.deepEqual(Object.keys(copy).sort(), [...LANGS].sort());
});

test('French and Dutch copy match the English structure', () => {
  const problems = [];
  for (const lang of LANGS.slice(1)) compareShape(copy.en, copy[lang], `copy.${lang}`, problems);
  assert.deepEqual(problems, []);
});

test('filter labels line up with the project categories', () => {
  for (const lang of LANGS) assert.equal(copy[lang].filters.length, CATEGORIES.length + 1, `copy.${lang}.filters`);
});

test('projects have unique ids, known categories and complete translations', () => {
  const ids = projects.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate project id');
  const problems = [];
  for (const project of projects) {
    assert.ok(CATEGORIES.includes(project.category), `${project.id}: unknown category "${project.category}"`);
    assert.ok(Array.isArray(project.stack) && project.stack.length > 0, `${project.id}: empty stack`);
    const { id, category, stack, url, title, ...localised } = project;
    findIncompleteTranslations(localised, project.id, problems);
  }
  assert.deepEqual(problems, []);
});

test('case studies have complete EN/FR/NL text and workflow stages', () => {
  const problems = [];
  for (const [name, study] of Object.entries(cases)) {
    assert.ok(Array.isArray(study.stages) && study.stages.length > 0, `${name}: no workflow stages`);
    const stageIds = study.stages.map((s) => s.id);
    assert.equal(new Set(stageIds).size, stageIds.length, `${name}: duplicate stage id`);
    findIncompleteTranslations(study, name, problems);
  }
  assert.deepEqual(problems, []);
});

// Selected projects open CaseStudy via click or ?project=<id>; a missing entry would crash the dialog.
test('every selected project has a case study, and every case study has a project', () => {
  const projectIds = projects.map((p) => p.id).sort();
  for (const id of projectIds) assert.ok(id in cases, `${id}: no case study in src/cases/index.js`);
  assert.deepEqual(Object.keys(cases).sort(), projectIds, 'case study without a matching project');
});

// Featured cards have no case study, so they must link straight to their repository.
test('featured projects are repo-only links', () => {
  for (const project of featured) {
    assert.equal(project.repoOnly, true, `${project.id}: featured project must be repoOnly`);
    assert.match(project.url ?? '', /^https:\/\/github\.com\//, `${project.id}: missing GitHub url`);
    assert.ok(!(project.id in cases), `${project.id}: featured project should not have a case study`);
  }
});

test('linked CV files are shipped in public/', () => {
  for (const [lang, href] of Object.entries(CV)) {
    assert.ok(existsSync(`${publicDir}${href}`), `CV.${lang} points to missing file ${href}`);
  }
});
