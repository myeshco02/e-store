import { randomUUID } from 'node:crypto';
import {
  SubscriptionQueries,
  SubscriptionRepository,
} from '../../application/ports.js';
import type { SubscriptionView } from '../../application/subscription-view.js';
import { type CustomerId, SubscriptionId } from '../../domain/ids.js';
import { Subscription } from '../../domain/subscription.js';
import type { PrismaService } from './prisma.service.js';
import { toRow, toSnapshot } from './subscription.mapper.js';

export class PrismaSubscriptionRepository extends SubscriptionRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async nextId(): Promise<SubscriptionId> {
    return SubscriptionId(randomUUID());
  }

  async findById(id: SubscriptionId): Promise<Subscription | null> {
    const row = await this.prisma.subscription.findUnique({ where: { id } });
    return row && Subscription.restore(toSnapshot(row));
  }

  /** The aggregate is one row, so a single upsert keeps it consistent. */
  async save(subscription: Subscription): Promise<void> {
    const row = toRow(subscription.toSnapshot());
    await this.prisma.subscription.upsert({
      where: { id: row.id },
      create: row,
      update: row,
    });
  }
}

/** Reads only the columns of the view; no aggregate is rebuilt. */
export class PrismaSubscriptionQueries extends SubscriptionQueries {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async listByCustomer(customerId: CustomerId): Promise<SubscriptionView[]> {
    const rows = await this.prisma.subscription.findMany({
      where: { customerId },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        boxType: true,
        boxCount: true,
        shippingRound: true,
        status: true,
        plannedChangeKind: true,
        resumeDeadline: true,
      },
    });
    return rows.map((row) => ({
      id: row.id,
      boxType: row.boxType,
      boxCount: row.boxCount,
      shippingRound: row.shippingRound,
      status: row.status,
      plannedChange: row.plannedChangeKind,
      resumeDeadline: row.resumeDeadline && formatCycle(row.resumeDeadline),
    }));
  }
}

/** Must match toView (SubscriptionCycle.toString()): "2027-06". */
function formatCycle(firstDay: Date): string {
  return firstDay.toISOString().slice(0, 7);
}
