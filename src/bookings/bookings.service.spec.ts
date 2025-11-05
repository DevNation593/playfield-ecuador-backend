import { Test, TestingModule } from '@nestjs/testing';
import { BookingsService } from './bookings.service';
import { PrismaService } from '../prisma.service';
import { RedisService } from '../redis.service';
import { BadRequestException } from '@nestjs/common';

describe('BookingsService', () => {
  let service: BookingsService;
  let prisma: PrismaService;
  let redis: RedisService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        {
          provide: PrismaService,
          useValue: {
            booking: {
              findMany: jest.fn(),
              findUnique: jest.fn(),
              create: jest.fn(),
              update: jest.fn(),
            },
          },
        },
        {
          provide: RedisService,
          useValue: {
            acquireLock: jest.fn(),
            releaseLock: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);
    prisma = module.get<PrismaService>(PrismaService);
    redis = module.get<RedisService>(RedisService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a booking if slot is available', async () => {
    (redis.acquireLock as jest.Mock).mockResolvedValue(true);
    (prisma.booking.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.booking.create as jest.Mock).mockResolvedValue({
      id: 'booking1',
      tenantId: 'tenant1',
      userId: 'user1',
      fieldId: 'field1',
      startAt: new Date('2025-10-19T10:00:00Z'),
      endAt: new Date('2025-10-19T11:00:00Z'),
      status: 'PENDING',
    });

    const result = await service.create('tenant1', 'user1', {
      fieldId: 'field1',
      startAt: '2025-10-19T10:00:00Z',
      endAt: '2025-10-19T11:00:00Z',
    });

    expect(result.id).toBe('booking1');
    expect(redis.releaseLock).toHaveBeenCalled();
  });

  it('should throw if slot is already booked', async () => {
    (redis.acquireLock as jest.Mock).mockResolvedValue(true);
    (prisma.booking.findMany as jest.Mock).mockResolvedValue([{ id: 'existing' }]);

    await expect(
      service.create('tenant1', 'user1', {
        fieldId: 'field1',
        startAt: '2025-10-19T10:00:00Z',
        endAt: '2025-10-19T11:00:00Z',
      })
    ).rejects.toThrow(BadRequestException);

    expect(redis.releaseLock).toHaveBeenCalled();
  });
});
