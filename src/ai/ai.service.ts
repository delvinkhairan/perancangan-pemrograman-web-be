import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Priority } from '@prisma/client';
import type { ParsedTask } from './interfaces/parsed-task.interface';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const VALID_PRIORITIES: Priority[] = ['low', 'medium', 'high'];

interface GroqChatResponse {
  choices?: { message?: { content?: string } }[];
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly apiKey: string | undefined;
  private readonly model: string;

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.get<string>('GROQ_API_KEY');
    this.model =
      this.config.get<string>('GROQ_MODEL') ?? 'openai/gpt-oss-120b';
  }

  async parseTask(text: string): Promise<ParsedTask> {
    if (!this.apiKey) {
      throw new BadGatewayException('GROQ_API_KEY belum diset di server');
    }

    const today = new Date().toISOString().slice(0, 10);
    const systemPrompt = [
      `Hari ini tanggal ${today}.`,
      'Ekstrak teks pengguna menjadi JSON dengan field:',
      '{"title": string, "description": string | null, "dueDate": ISO8601 string | null, "priority": "low" | "medium" | "high"}',
      'Kembalikan HANYA objek JSON valid tanpa markdown.',
    ].join('\n');

    const res = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: text },
        ],
      }),
    });

    if (!res.ok) {
      this.logger.error(`Groq API error: ${res.status}`);
      throw new BadGatewayException('Gagal memanggil layanan AI');
    }

    const data = (await res.json()) as GroqChatResponse;
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') {
      throw new BadGatewayException('Respons AI kosong');
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new BadGatewayException('Respons AI tidak valid');
    }

    const rawPriority =
      typeof parsed.priority === 'string'
        ? parsed.priority.trim().toLowerCase()
        : 'medium';
    const priority: Priority = VALID_PRIORITIES.includes(
      rawPriority as Priority,
    )
      ? (rawPriority as Priority)
      : 'medium';

    const title =
      typeof parsed.title === 'string' && parsed.title.trim().length > 0
        ? parsed.title.trim().slice(0, 200)
        : text.trim().slice(0, 200);

    const description =
      typeof parsed.description === 'string' &&
      parsed.description.trim().length > 0
        ? parsed.description.trim().slice(0, 1000)
        : null;

    let dueDate: string | null = null;
    if (typeof parsed.dueDate === 'string' && parsed.dueDate.trim()) {
      const d = new Date(parsed.dueDate);
      if (!Number.isNaN(d.getTime())) {
        dueDate = d.toISOString();
      }
    }

    return { title, description, dueDate, priority };
  }
}
