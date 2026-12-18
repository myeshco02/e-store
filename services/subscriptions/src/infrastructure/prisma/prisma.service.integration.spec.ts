import { PrismaService } from './prisma.service.js';

describe('PrismaService', () => {
  it('onModuleInit_unreachableDatabase_rejects', async () => {
    const prisma = new PrismaService(
      'postgresql://estore:estore@127.0.0.1:1/estore',
    );

    await expect(prisma.onModuleInit()).rejects.toThrow();

    await prisma.$disconnect();
  });
});
