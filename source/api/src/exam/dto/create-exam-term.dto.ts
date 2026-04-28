import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsISO8601, IsInt, Min, IsOptional } from 'class-validator';

export class CreateExamTermDto {
  @ApiProperty({ description: 'ID CourseOffering, pre ktorý sa vypisuje termín' })
  @IsString() @IsNotEmpty()
  offeringId!: string;

  @ApiProperty({ description: 'Dátum a čas termínu v ISO formáte', example: '2025-01-20T09:00:00' })
  @IsISO8601()
  date!: string;

  @ApiProperty({ description: 'Miestnosť', required: false })
  @IsOptional()
  @IsString()
  room?: string;

  @ApiProperty({ description: 'Kapacita', example: 30 })
  @IsInt() @Min(1)
  capacity!: number;
}
