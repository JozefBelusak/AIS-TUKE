import { IsArray, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class SlotDto {
  @IsString() weekday!: string;         // "MON" | "TUE" | ...
  @IsString() startsAt!: string;        // "08:00"
  @IsString() endsAt!: string;          // "09:40"
  @IsOptional() @IsString() room?: string;
  @IsString() slotType!: string;        // "LECTURE" | "LAB" | "SEMINAR"
}

export class CreateOfferingDto {
  @IsString() courseId!: string;
  @IsInt() @Min(1) capacity!: number;
  @IsOptional() @IsString() groupLabel?: string;

  @IsOptional() @IsArray() @ValidateNested({ each: true })
  @Type(() => SlotDto)
  slots?: SlotDto[];
}
