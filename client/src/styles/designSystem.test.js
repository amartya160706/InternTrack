import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const folder = dirname(fileURLToPath(import.meta.url));
const read = (file) => readFileSync(join(folder, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const declarations = (css) => [...css.matchAll(/([\w-]+)\s*:\s*([^;{}]+);/g)].map(([, property, value]) => ({ property, value }));

const tokens = Object.fromEntries(declarations(read('tokens.css')).map(({ property, value }) => [property, value]));
const sheets = readdirSync(folder).filter((file) => file.endsWith('.css') && file !== 'tokens.css').map((file) => ({ file, css: read(file) }));
const allCss = sheets.map(({ css }) => css).join('\n');
const usedNames = (css) => new Set([...css.matchAll(/var\((--[\w-]+)/g)].map(([, name]) => name));

describe('design tokens', () => {
  it.each([
    ['colour', ({ value }) => /#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(|\b(?:white|black)\b/i.test(value)],
    ['type size', ({ property, value }) => property === 'font-size' && !value.startsWith('var(--text-')],
    ['radius', ({ property, value }) => property.endsWith('radius') && /\d(?:px|rem|%)/.test(value)],
    ['shadow', ({ property, value }) => property === 'box-shadow' && !/^(?:var\(--shadow-|0 0 0 \dpx var\()/.test(value)],
    ['duration', ({ property, value }) => /^(?:transition|animation)/.test(property) && !value.includes('!important') && /[1-9]m?s\b/.test(value)],
    ['layer', ({ property, value }) => property === 'z-index' && !/^(?:var\(--layer-|1$)/.test(value)],
  ])('are the only place with a raw %s', (_kind, isRaw) => {
    const found = sheets.flatMap(({ file, css }) => declarations(css).filter(isRaw).map(({ property, value }) => `${file}: ${property}: ${value}`));
    expect(found).toEqual([]);
  });

  it('exist for every variable in use, and are all in use', () => {
    const local = new Set(declarations(allCss).map(({ property }) => property).filter((property) => property.startsWith('--')));
    const used = usedNames(allCss);
    expect([...used].filter((name) => !(name in tokens) && !local.has(name))).toEqual([]);
    const usedByTokens = usedNames(Object.values(tokens).join(' '));
    expect(Object.keys(tokens).filter((name) => !used.has(name) && !usedByTokens.has(name))).toEqual([]);
  });

  it('keep to the two documented breakpoints', () => {
    const widths = [...allCss.matchAll(/@media \((?:max|min)-width: ([^)]+)\)/g)].map(([, width]) => width);
    expect(new Set(widths)).toEqual(new Set(['45rem', '64rem']));
  });
});

/** Contrast ratio as WCAG 2.2 defines it. */
function contrast(first, second) {
  const [lighter, darker] = [first, second].map((name) => {
    let value = `var(${name})`;
    while (value.startsWith('var(')) value = tokens[value.slice(4, -1)];
    const [red, green, blue] = [1, 3, 5]
      .map((start) => Number.parseInt(value.slice(start, start + 2), 16) / 255)
      .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  }).sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

const statuses = ['applied', 'assessment', 'interview', 'offered', 'rejected'];
const lightSurfaces = ['page', 'surface', 'surface-sunken', 'surface-hover'].map((name) => `--color-${name}`);
const pairs = (names, backgrounds) => names.flatMap((name) => backgrounds.map((background) => [name, background]));

describe('contrast', () => {
  it.each([
    ...pairs(['ink', 'text', 'muted', 'primary', 'primary-hover', 'danger-text'].map((name) => `--color-${name}`), lightSurfaces),
    ...pairs(['--color-on-primary'], ['primary', 'primary-hover', 'danger', 'danger-hover'].map((name) => `--color-${name}`)),
    ...pairs(['--color-on-inverse', '--color-on-inverse-text', '--color-on-inverse-muted'], ['--color-inverse', '--color-inverse-raised']),
    ...pairs(['--color-ink', '--color-primary-hover'], ['--color-primary-soft']),
    ...pairs(['--color-ink', '--color-muted', '--color-danger-text', '--color-danger-hover'], ['--color-danger-soft']),
    ['--color-success-text', '--color-success-soft'],
    ...statuses.map((status) => [`--status-${status}-ink`, `--status-${status}-soft`]),
  ])('of the text %s on %s is at least 4.5 to 1', (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ...pairs(['--color-line-strong', '--focus-color'], lightSurfaces),
    ...pairs(['--focus-color-inverse', '--color-accent'], ['--color-inverse', '--color-inverse-raised']),
    ...statuses.map((status) => [`--status-${status}-mark`, '--color-surface']),
  ])('of the border, icon or focus ring %s on %s is at least 3 to 1', (mark, background) => {
    expect(contrast(mark, background)).toBeGreaterThanOrEqual(3);
  });
});
