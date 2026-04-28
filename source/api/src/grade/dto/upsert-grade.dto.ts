import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class UpsertGradeDto {
  @ApiProperty()
  @IsString() @IsNotEmpty()
  offeringId!: string;

  @ApiProperty()
  @IsString() @IsNotEmpty()
  studentId!: string;

  @ApiProperty({ description: 'Priebežné body (PH)' })
  @IsInt() @Min(0)
  ph!: number;

  @ApiProperty({ description: 'Záverečné body (ZH)' })
  @IsInt() @Min(0)
  zh!: number;
}
