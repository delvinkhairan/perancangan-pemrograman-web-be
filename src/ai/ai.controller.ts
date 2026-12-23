import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AiService } from './ai.service';
import { ParseTaskDto } from './dto/parse-task.dto';

@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('parse-task')
  parseTask(@Body() dto: ParseTaskDto) {
    return this.aiService.parseTask(dto.text);
  }
}
