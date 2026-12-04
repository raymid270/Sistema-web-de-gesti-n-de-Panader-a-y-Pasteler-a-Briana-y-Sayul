import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { createInMemoryPrisma } from './mock-prisma';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private usingMock = false;

  constructor() {
    super({
      datasources: {
        db: {
          url: process.env.DATABASE_URL || 'mysql://mock:mock@localhost:3306/mock',
        },
      },
    });
  }

  private activateMock(reason: string): void {
    if (this.usingMock) return;
    this.usingMock = true;
    this.logger.warn(`${reason} — using in-memory Prisma mock`);
    const mock = createInMemoryPrisma();
    for (const [key, value] of Object.entries(mock)) {
      Object.defineProperty(this, key, {
        value,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }
  }

  async onModuleInit(): Promise<void> {
    if (!process.env.DATABASE_URL) {
      this.activateMock('DATABASE_URL is not configured');
      return;
    }
    try {
      await this.$connect();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.activateMock(`Database connection failed (${message})`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.usingMock) {
      await this.$disconnect();
    }
  }
}
