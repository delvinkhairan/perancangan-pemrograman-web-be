import { IsString, MaxLength, MinLength } from 'class-validator';

export class ParseTaskDto {
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  text: string;
}
