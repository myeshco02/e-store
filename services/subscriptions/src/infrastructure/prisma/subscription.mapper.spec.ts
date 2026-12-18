import type { SubscriptionSnapshot } from '../../domain/subscription.js';
import { toRow, toSnapshot } from './subscription.mapper.js';

const active: SubscriptionSnapshot = {
  id: '6f1c2a40-7d1e-4b8a-9a52-3a1f0c9e2b11',
  customerId: '0b7e5d0c-2f44-4e71-8f39-1c2d3e4f5a6b',
  boxType: 'ESPRESSO',
  boxCount: 2,
  shippingRound: 1,
  address: {
    recipient: 'Anna Kowalska',
    street: 'Długa 1',
    postalCode: '00-001',
    city: 'Warszawa',
  },
  status: 'ACTIVE',
  pauseReason: null,
  resumeDeadline: null,
  lastShippedCycle: null,
  realizationCycle: null,
  plannedChange: null,
};

describe('subscription mapper', () => {
  it.each<[string, SubscriptionSnapshot]>([
    ['active', active],
    [
      'paused by customer',
      {
        ...active,
        status: 'PAUSED',
        pauseReason: 'CUSTOMER',
        resumeDeadline: { year: 2027, month: 3 },
        lastShippedCycle: { year: 2026, month: 12 },
      },
    ],
    [
      'in progress with planned box count',
      {
        ...active,
        boxType: 'FILTER',
        status: 'IN_PROGRESS',
        realizationCycle: { year: 2027, month: 1 },
        lastShippedCycle: { year: 2026, month: 12 },
        plannedChange: { kind: 'BOX_COUNT', boxCount: 5 },
      },
    ],
    [
      'in progress with planned cancellation',
      {
        ...active,
        status: 'IN_PROGRESS',
        realizationCycle: { year: 2027, month: 1 },
        plannedChange: { kind: 'CANCELLATION' },
      },
    ],
    ['ended', { ...active, status: 'ENDED' }],
  ])('toSnapshot_rowFromToRow_%s_returnsSameSnapshot', (_, snapshot) => {
    const row = toRow(snapshot);

    const restored = toSnapshot(row);

    expect(restored).toEqual(snapshot);
  });

  it('toRow_cycle_storesFirstDayOfMonthInUtc', () => {
    const row = toRow({ ...active, resumeDeadline: { year: 2027, month: 3 } });

    expect(row.resumeDeadline).toEqual(new Date(Date.UTC(2027, 2, 1)));
  });

  it('toRow_plannedBoxCount_storesKindAndCount', () => {
    const row = toRow({
      ...active,
      plannedChange: { kind: 'BOX_COUNT', boxCount: 4 },
    });

    expect(row.plannedChangeKind).toBe('BOX_COUNT');
    expect(row.plannedChangeBoxCount).toBe(4);
  });

  it('toSnapshot_plannedBoxCountWithoutCount_throws', () => {
    const row = { ...toRow(active), plannedChangeKind: 'BOX_COUNT' as const };

    expect(() => toSnapshot(row)).toThrow(/planned box count/);
  });
});
