import { Test, TestingModule } from '@nestjs/testing';
import { AvailabilityService } from './availability.service';
import { PrismaService } from '../prisma.service';

describe('AvailabilityService', () => {
  let service: AvailabilityService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AvailabilityService,
        {
          provide: PrismaService,
          useValue: {
            field: {
              findUnique: jest.fn(),
            },
            booking: {
              findMany: jest.fn(),
            },
            blackout: {
              findMany: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<AvailabilityService>(AvailabilityService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should generate 30-min slots for a given date', async () => {
    const mockField = {
      id: 'field1',
      tenantId: 'tenant1',
      venueId: 'venue1',
      name: 'Field A',
      venue: {
        openingHours: {
          0: { open: '08:00', close: '10:00' }, // Sunday
        },
      },
      pricings: [
        {
          dayOfWeek: 0,
          pricePerHour: 100,
        },
      ],
    };

    (prisma.field.findUnique as jest.Mock).mockResolvedValue(mockField);
    (prisma.booking.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.blackout.findMany as jest.Mock).mockResolvedValue([]);

    const slots = await service.getSlots('field1', '2025-10-19'); // Sunday
    expect(slots.length).toBeGreaterThan(0);
    expect(slots[0]).toHaveProperty('startAt');
    expect(slots[0]).toHaveProperty('endAt');
    expect(slots[0]).toHaveProperty('available');
    expect(slots[0]).toHaveProperty('pricePerHalfHour');
  });
});
