import {
  IsString, IsOptional, IsEnum, IsMongoId, IsNumber,
  IsBoolean, IsEmail, IsDateString, MaxLength, Min, Max
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateStudentDto {
  @IsString()
  @MaxLength(20)
  studentCode: string;

  @IsString()
  @MaxLength(200)
  fullName: string;

  @IsEnum(['male', 'female', 'other'])
  gender: string;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsMongoId()
  classId: string;

  @IsMongoId()
  majorId: string;

  @IsMongoId()
  facultyId: string;

  @Type(() => Number)
  @IsNumber()
  @Min(2000)
  enrollmentYear: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  graduationYear?: number;

  // Academic data
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0) @Max(4)
  gpa?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0) @Max(10)
  gpaSemester1?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0) @Max(10)
  gpaSemester2?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  totalCreditsEarned?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  totalCreditsRequired?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  failedSubjects?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  absentSessions?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0) @Max(3)
  warningCount?: number;

  // Financial
  @IsOptional()
  @IsBoolean()
  hasScholarship?: boolean;

  @IsOptional()
  @IsBoolean()
  tuitionDebt?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  tuitionDebtAmount?: number;

  // Family
  @IsOptional()
  @IsBoolean()
  isPolicyStudent?: boolean;

  @IsOptional()
  @IsBoolean()
  isInPovertyHousehold?: boolean;

  @IsOptional()
  @IsEnum(['urban', 'rural', 'remote'])
  residenceType?: string;
}

export class UpdateStudentDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsMongoId()
  classId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0) @Max(4)
  gpa?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0) @Max(10)
  gpaSemester1?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0) @Max(10)
  gpaSemester2?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  totalCreditsEarned?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  failedSubjects?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  absentSessions?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0) @Max(3)
  warningCount?: number;

  @IsOptional()
  @IsBoolean()
  hasScholarship?: boolean;

  @IsOptional()
  @IsBoolean()
  tuitionDebt?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  tuitionDebtAmount?: number;

  @IsOptional()
  @IsEnum(['studying', 'graduated', 'dropped_out', 'suspended', 'transferred', 'deferred'])
  status?: string;

  @IsOptional()
  @IsString()
  dropoutReason?: string;

  @IsOptional()
  @IsDateString()
  dropoutDate?: string;
}

export class QueryStudentDto {
  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  @IsMongoId()
  classId?: string;

  @IsOptional()
  @IsMongoId()
  majorId?: string;

  @IsOptional()
  @IsMongoId()
  facultyId?: string;

  @IsOptional()
  @IsEnum(['studying', 'graduated', 'dropped_out', 'suspended', 'transferred', 'deferred'])
  status?: string;

  @IsOptional()
  @IsEnum(['male', 'female', 'other'])
  gender?: string;

  @IsOptional()
  @Type(() => Number)
  enrollmentYear?: number;

  @IsOptional()
  @IsBoolean()
  hasScholarship?: boolean;

  @IsOptional()
  @IsBoolean()
  tuitionDebt?: boolean;

  @IsOptional()
  @Type(() => Number)
  minGpa?: number;

  @IsOptional()
  @Type(() => Number)
  maxGpa?: number;

  @IsOptional()
  @Type(() => Number)
  minWarningCount?: number;

  @IsOptional()
  sortBy?: string; // gpa, warningCount, createdAt

  @IsOptional()
  sortOrder?: 'asc' | 'desc';

  @IsOptional()
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  limit?: number;
}

export class BulkGenerateDto {
  @Type(() => Number)
  @IsNumber()
  @Min(1) @Max(500)
  count: number;

  @IsMongoId()
  classId: string;

  @IsMongoId()
  majorId: string;

  @IsMongoId()
  facultyId: string;

  @Type(() => Number)
  @IsNumber()
  @Min(2000)
  enrollmentYear: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0) @Max(1)
  highRiskRatio?: number;
}
