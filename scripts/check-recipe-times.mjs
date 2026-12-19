import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = '.vercel/output/static/recipes';
const noCook = new Set([
  'popcorn-slice',
  'salted-date-caramel-protein-shake',
  'tiramisu-protein-overnight-oats',
  'tzatziki-cucumber-chicken-salad',
]);
const variableCook = 'easy-boneless-wings';
const checked = new Set();

for (const { name: slug, isDirectory } of readdirSync(root, { withFileTypes: true }).map((e) => ({
  name: e.name,
  isDirectory: e.isDirectory(),
}))) {
  if (!isDirectory) continue;
  const html = readFileSync(join(root, slug, 'index.html'), 'utf8');
  const recipe = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]))
    .find((schema) => schema['@type'] === 'Recipe');
  assert.ok(recipe, `${slug}: missing Recipe JSON-LD`);
  assert.match(recipe.prepTime ?? '', /^PT[1-9]\d*M$/, `${slug}: invalid prep time`);
  if (slug === variableCook) {
    assert.equal(recipe.cookTime, undefined, 'Wings reheating depends on the package');
    assert.match(html, /Reheating time and temperature depend on the chicken tender package/);
  } else if (noCook.has(slug)) {
    assert.equal(recipe.cookTime, 'PT0M', `${slug}: zero cook time must be preserved`);
  } else {
    assert.match(recipe.cookTime ?? '', /^PT[1-9]\d*M$/, `${slug}: invalid cook time`);
  }
  checked.add(slug);
}
for (const slug of [...noCook, variableCook]) assert.ok(checked.has(slug), `${slug}: not rendered`);
assert.ok(checked.size >= 31, 'Expected the full recipe collection');
console.log(`Checked prep/cook markup for ${checked.size} recipes.`);
