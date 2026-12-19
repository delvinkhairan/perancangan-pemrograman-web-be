import type { Priority } from '@prisma/client';

export interface ParsedTask {
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: Priority;
}
