import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AiService } from './ai.service';
import { ParseTaskDto } from './dto/parse-task.dto';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('parse-task')
  parseTask(@Body() dto: ParseTaskDto) {
    return this.aiService.parseTask(dto.text);
  }
}
