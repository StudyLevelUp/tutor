import { describe, expect, it } from 'vitest';
import en from './messages/en.json';
import si from './messages/si.json';

/** Dotted paths of every string in a message tree, e.g. "nav.home". */
function keysOf(tree: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    if (key.startsWith('_')) return []; // notes for translators, not UI strings
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'object' && value !== null
      ? keysOf(value as Record<string, unknown>, path)
      : [path];
  });
}

describe('message files', () => {
  it('have the same keys in Sinhala and English', () => {
    const siKeys = new Set(keysOf(si));
    const enKeys = new Set(keysOf(en));
    expect([...enKeys].filter((key) => !siKeys.has(key))).toEqual([]);
    expect([...siKeys].filter((key) => !enKeys.has(key))).toEqual([]);
  });

  it('have no empty strings', () => {
    const empty = (tree: Record<string, unknown>) =>
      keysOf(tree).filter((path) => {
        const value = path
          .split('.')
          .reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], tree);
        return typeof value !== 'string' || value.trim() === '';
      });
    expect(empty(en)).toEqual([]);
    expect(empty(si)).toEqual([]);
  });

  it('use ZWJ in Sinhala conjuncts such as ප්‍ර (not a broken ප්ර)', () => {
    // "ප්‍රශ්න" needs U+200D between the virama and the RA; text pasted from
    // some tools drops it and renders as a broken conjunct.
    const text = JSON.stringify(si);
    expect(text.includes('්ර')).toBe(false);
  });
});
