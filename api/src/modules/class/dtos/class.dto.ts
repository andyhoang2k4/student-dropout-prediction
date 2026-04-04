import { IsString, IsOptional, IsEnum, IsMongoId, IsNumber, MaxLength, Min } from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class CreateClassDto {
  @IsString()
  @MaxLength(30)
  code: string;

  @IsString()
  @MaxLength(200)
  name: string;

  @IsMongoId()
  majorId: string;

  @IsMongoId()
  facultyId: string;

  @IsOptional()
  @IsMongoId()
  advisorId?: string;

  @IsString()
  academicYear: string; // VD: "2021-2025"

  @Type(() => Number)
  @IsNumber()
  @Min(2000)
  startYear: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  endYear?: number;
}

export class UpdateClassDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsMongoId()
  advisorId?: string;

  @IsOptional()
  @Transform(({ value }) => (['undefined', 'null', ''].includes(value) ? undefined : value))
  @IsEnum(['active', 'graduated', 'inactive'])
  status?: string;
}

export class QueryClassDto {
  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  @IsMongoId()
  majorId?: string;

  @IsOptional()
  @IsMongoId()
  facultyId?: string;

  @IsOptional()
  @Transform(({ value }) => (['undefined', 'null', ''].includes(value) ? undefined : value))
  @IsEnum(['active', 'graduated', 'inactive'])
  status?: string;

  @IsOptional()
  @Type(() => Number)
  startYear?: number;

  @IsOptional()
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  limit?: number;
}
