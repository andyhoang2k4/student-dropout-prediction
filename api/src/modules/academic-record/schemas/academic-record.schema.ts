import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ _id: false })
export class SubjectResult {
  @Prop({ required: true })
  subjectCode: string;

  @Prop({ required: true })
  subjectName: string;

  @Prop({ required: true })
  credits: number;

  @Prop({ min: 0, max: 10 })
  midtermScore?: number;

  @Prop({ min: 0, max: 10 })
  finalScore?: number;

  @Prop({ min: 0, max: 10 })
  totalScore?: number;

  @Prop({ min: 0, max: 4 })
  gradePoint?: number; // Điểm theo thang 4

  @Prop()
  letterGrade?: string; // A, B, C, D, F

  @Prop({ default: false })
  isPassed: boolean;

  @Prop({ default: false })
  isRetake: boolean;

  @Prop({ default: 0 })
  absentSessions: number;
}

@Schema({ collection: 'academic_records', timestamps: true })
export class AcademicRecord extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true })
  studentId: Types.ObjectId;

  @Prop({ required: true })
  semester: number; // Học kỳ (1, 2, 3...)

  @Prop({ required: true })
  academicYear: string; // Năm học (VD: 2023-2024)

  @Prop({ default: 0, min: 0, max: 10 })
  semesterGpa: number; // GPA kỳ này (thang 10)

  @Prop({ default: 0, min: 0, max: 4 })
  semesterGpaScale4: number; // GPA kỳ này (thang 4)

  @Prop({ default: 0 })
  registeredCredits: number; // Số tín chỉ đăng ký

  @Prop({ default: 0 })
  earnedCredits: number; // Số tín chỉ tích lũy được

  @Prop({ default: 0 })
  failedCredits: number; // Số tín chỉ không qua

  @Prop({ type: [SubjectResult], default: [] })
  subjects: SubjectResult[];

  @Prop({ default: false })
  hasAcademicWarning: boolean; // Cảnh báo học vụ kỳ này

  @Prop()
  warningLevel?: number; // Mức cảnh báo (1, 2, 3)

  @Prop({ default: Date.now })
  createdAt: Date;

  @Prop({ default: Date.now })
  updatedAt: Date;
}

export const AcademicRecordSchema = SchemaFactory.createForClass(AcademicRecord);
AcademicRecordSchema.index({ studentId: 1, semester: 1, academicYear: 1 }, { unique: true });
AcademicRecordSchema.index({ studentId: 1 });
