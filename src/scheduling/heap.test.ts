import { describe, it, expect } from 'vitest';
import { MinHeap } from './heap';

const numeric = (a: number, b: number) => a - b;

describe('MinHeap', () => {
  it('always exposes the smallest element at the top', () => {
    const heap = new MinHeap<number>(numeric);
    [5, 1, 8, 3, 9, 2, 7].forEach((n) => heap.push(n));
    expect(heap.peek()).toBe(1);
    expect(heap.size).toBe(7);
  });

  it('pops elements in ascending order', () => {
    const heap = new MinHeap<number>(numeric);
    const input = [5, 1, 8, 3, 9, 2, 7, 0, 4, 6];
    input.forEach((n) => heap.push(n));
    const popped: number[] = [];
    while (heap.size > 0) popped.push(heap.pop()!);
    expect(popped).toEqual([...input].sort(numeric));
  });

  it('works as a bounded top-K queue by evicting the smallest', () => {
    const k = 3;
    const heap = new MinHeap<number>(numeric);
    for (const n of [4, 10, 1, 7, 9, 2, 8]) {
      if (heap.size < k) heap.push(n);
      else if (n > heap.peek()!) {
        heap.pop();
        heap.push(n);
      }
    }
    expect(heap.toSortedArray().sort((a, b) => b - a)).toEqual([10, 9, 8]);
  });

  it('returns undefined when popping or peeking an empty heap', () => {
    const heap = new MinHeap<number>(numeric);
    expect(heap.peek()).toBeUndefined();
    expect(heap.pop()).toBeUndefined();
  });

  it('matches a sorting oracle on random input', () => {
    const heap = new MinHeap<number>(numeric);
    const input = Array.from({ length: 500 }, () => Math.floor(Math.random() * 1000));
    input.forEach((n) => heap.push(n));
    const popped: number[] = [];
    while (heap.size > 0) popped.push(heap.pop()!);
    expect(popped).toEqual([...input].sort(numeric));
  });
});
