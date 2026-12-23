import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { TasksService } from './tasks.service';

describe('TasksService', () => {
  let service: TasksService;
  let prisma: {
    task: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      task: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [TasksService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  describe('findAll', () => {
    it('applies default pagination and no filter when done is not provided', async () => {
      prisma.task.findMany.mockResolvedValue([]);

      await service.findAll({});

      expect(prisma.task.findMany).toHaveBeenCalledWith({
        where: undefined,
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 20,
      });
    });

    it('filters by done and applies custom pagination', async () => {
      prisma.task.findMany.mockResolvedValue([]);

      await service.findAll({ done: true, skip: 10, take: 5 });

      expect(prisma.task.findMany).toHaveBeenCalledWith({
        where: { done: true },
        orderBy: { createdAt: 'desc' },
        skip: 10,
        take: 5,
      });
    });
  });

  describe('findOne', () => {
    it('returns the task when found', async () => {
      const task = { id: '1', title: 'Test' };
      prisma.task.findUnique.mockResolvedValue(task);

      await expect(service.findOne('1')).resolves.toEqual(task);
    });

    it('throws NotFoundException when task does not exist', async () => {
      prisma.task.findUnique.mockResolvedValue(null);

      await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('creates a task with the given data', async () => {
      const dto = { title: 'New task', priority: 'high' as const };
      const created = { id: '1', ...dto };
      prisma.task.create.mockResolvedValue(created);

      const result = await service.create(dto);

      expect(prisma.task.create).toHaveBeenCalledWith({
        data: {
          title: dto.title,
          description: undefined,
          dueDate: undefined,
          priority: dto.priority,
        },
      });
      expect(result).toEqual(created);
    });
  });

  describe('update', () => {
    it('throws NotFoundException when task does not exist', async () => {
      prisma.task.findUnique.mockResolvedValue(null);

      await expect(service.update('missing', { done: true })).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.task.update).not.toHaveBeenCalled();
    });

    it('updates an existing task', async () => {
      prisma.task.findUnique.mockResolvedValue({ id: '1' });
      const updated = { id: '1', done: true };
      prisma.task.update.mockResolvedValue(updated);

      const result = await service.update('1', { done: true });

      expect(result).toEqual(updated);
    });
  });

  describe('remove', () => {
    it('throws NotFoundException when task does not exist', async () => {
      prisma.task.findUnique.mockResolvedValue(null);

      await expect(service.remove('missing')).rejects.toThrow(NotFoundException);
      expect(prisma.task.delete).not.toHaveBeenCalled();
    });

    it('deletes an existing task', async () => {
      prisma.task.findUnique.mockResolvedValue({ id: '1' });
      prisma.task.delete.mockResolvedValue({ id: '1' });

      await service.remove('1');

      expect(prisma.task.delete).toHaveBeenCalledWith({ where: { id: '1' } });
    });
  });
});
