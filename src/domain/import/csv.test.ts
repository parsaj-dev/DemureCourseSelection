import { describe, it, expect } from 'vitest';
import { parseCsvRows } from './csv';

describe('parseCsvRows', () => {
  it('splits plain rows and fields', () => {
    expect(parseCsvRows('a,b,c\n1,2,3')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ]);
  });

  it('keeps commas inside quoted fields', () => {
    expect(parseCsvRows('name,note\n"Smith, Jane",hi')).toEqual([
      ['name', 'note'],
      ['Smith, Jane', 'hi'],
    ]);
  });

  it('unescapes doubled quotes', () => {
    expect(parseCsvRows('q\n"she said ""hi"""')).toEqual([['q'], ['she said "hi"']]);
  });

  it('handles CRLF line endings and a trailing newline', () => {
    expect(parseCsvRows('a,b\r\n1,2\r\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });
});
