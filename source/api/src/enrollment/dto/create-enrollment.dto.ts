import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateEnrollmentDto {
  @ApiProperty({ example: 'offeringId-uuid/cuid' })
  @IsString()
  @IsNotEmpty()
  offeringId!: string;

  @ApiProperty({ example: 'studentUserId-uuid/cuid' })
  @IsString()
  @IsNotEmpty()
  studentId!: string;
}
