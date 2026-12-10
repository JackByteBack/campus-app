import { describe, expect, it } from 'vitest';

import { splitCost } from '../lib/split';
import { canSeeSlot, canTargetBatch } from '../lib/permissions';
import { buildUpiLink, isLikelyUpiVpa } from '../lib/upi';

describe('splitCost', () => {
  it('splits equally and assigns the rounding remainder to the last member', () => {
    const result = splitCost({
      total: 100,
      members: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      mode: 'equal',
    });
    expect(result).toEqual([
      { id: 'a', amount: 33.33 },
      { id: 'b', amount: 33.33 },
      { id: 'c', amount: 33.34 },
    ]);
    expect(result.reduce((sum, item) => sum + item.amount, 0)).toBeCloseTo(100, 2);
  });

  it('splits equally without drift for 6 members', () => {
    const result = splitCost({
      total: 1200,
      members: Array.from({ length: 6 }, (_, index) => ({ id: `m${index + 1}` })),
      mode: 'equal',
    });
    expect(result.every((item) => item.amount === 200)).toBe(true);
  });

  it('splits per student by page share and keeps the total exact', () => {
    const result = splitCost({
      total: 300,
      members: [
        { id: 'a', pages: 20 },
        { id: 'b', pages: 30 },
        { id: 'c', pages: 50 },
      ],
      ratePerPage: 2,
      mode: 'per_student',
    });
    expect(result).toEqual([
      { id: 'a', amount: 60 },
      { id: 'b', amount: 90 },
      { id: 'c', amount: 150 },
    ]);
  });
});

describe('permissions', () => {
  const student = { role: 'student' as const, division_id: 'division-a', batch_id: 'a1' };

  it('lets a student see theory slots for the division and practical slots only for their batch', () => {
    expect(canSeeSlot(student, { division_id: 'division-a', batch_id: null })).toBe(true);
    expect(canSeeSlot(student, { division_id: 'division-a', batch_id: 'a1' })).toBe(true);
    expect(canSeeSlot(student, { division_id: 'division-a', batch_id: 'a2' })).toBe(false);
    expect(canSeeSlot(student, { division_id: 'division-b', batch_id: null })).toBe(false);
  });

  it('lets staff target only assigned practical batches and theory without batch scope', () => {
    const lecturer = { role: 'lecturer' as const, division_id: 'division-a' };
    const practical = { role: 'practical_lecturer' as const, division_id: 'division-a' };
    expect(canTargetBatch(lecturer, 'division-a', null)).toBe(true);
    expect(canTargetBatch(lecturer, 'division-a', 'a1')).toBe(true);
    expect(canTargetBatch(practical, 'division-a', null)).toBe(false);
    expect(canTargetBatch(practical, 'division-a', 'a1')).toBe(true);
    expect(canTargetBatch(practical, 'division-b', 'b1')).toBe(false);
  });
});

describe('upi', () => {
  it('builds a parseable UPI deep link with INR and note', () => {
    const link = buildUpiLink({ payeeVpa: 'collector@okaxis', payeeName: 'Sneha Patil', amount: 200, note: 'Campus print abc123' });
    expect(link.startsWith('upi://pay?')).toBe(true);
    const url = new URL(link);
    expect(url.searchParams.get('pa')).toBe('collector@okaxis');
    expect(url.searchParams.get('am')).toBe('200.00');
    expect(url.searchParams.get('cu')).toBe('INR');
  });

  it('validates common VPAs', () => {
    expect(isLikelyUpiVpa('name@okaxis')).toBe(true);
    expect(isLikelyUpiVpa('first.last-1@oksbi')).toBe(true);
    expect(isLikelyUpiVpa('not-a-upi')).toBe(false);
  });
});
