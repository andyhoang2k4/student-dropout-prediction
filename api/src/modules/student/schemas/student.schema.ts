import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'students', timestamps: true })
export class Student extends Document {
  // ── Thông tin cơ bản ──────────────────────────────────────────
  @Prop({ required: true, unique: true })
  studentCode: string; // Mã số sinh viên (VD: B20DCCN001)

  @Prop({ required: true })
  fullName: string;

  @Prop({ required: true, enum: ['male', 'female', 'other'] })
  gender: string;

  @Prop()
  dateOfBirth?: Date;

  @Prop()
  phone?: string;

  @Prop()
  email?: string;

  @Prop()
  address?: string;

  @Prop({ type: Types.ObjectId, ref: 'files' })
  avatarId?: Types.ObjectId;

  // ── Thông tin học tập ─────────────────────────────────────────
  @Prop({ type: Types.ObjectId, ref: 'ClassRoom', required: true })
  classId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Major', required: true })
  majorId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Faculty', required: true })
  facultyId: Types.ObjectId;

  @Prop({ required: true })
  enrollmentYear: number; // Năm nhập học

  @Prop()
  graduationYear?: number; // Năm tốt nghiệp dự kiến

  @Prop({ default: 1 })
  currentSemester: number; // Học kỳ hiện tại

  // ── Dữ liệu học thuật (dùng cho dự đoán) ─────────────────────
  @Prop({ default: 0, min: 0, max: 4 })
  gpa: number; // GPA tích lũy (thang 4)

  @Prop({ default: 0, min: 0, max: 10 })
  gpaSemester1: number; // Điểm TB học kỳ 1

  @Prop({ default: 0, min: 0, max: 10 })
  gpaSemester2: number; // Điểm TB học kỳ 2

  @Prop({ default: 0 })
  totalCreditsEarned: number; // Số tín chỉ đã tích lũy

  @Prop({ default: 0 })
  totalCreditsRequired: number; // Số tín chỉ yêu cầu

  @Prop({ default: 0 })
  failedSubjects: number; // Số môn trượt

  @Prop({ default: 0 })
  retakeSubjects: number; // Số môn học lại

  @Prop({ default: 0 })
  absentSessions: number; // Số buổi vắng

  @Prop({ default: 0 })
  warningCount: number; // Số lần cảnh báo học vụ (0-3)

  // ── Thông tin tài chính ───────────────────────────────────────
  @Prop({ default: false })
  hasScholarship: boolean; // Có học bổng không

  @Prop({ default: false })
  tuitionDebt: boolean; // Nợ học phí

  @Prop({ default: 0 })
  tuitionDebtAmount: number; // Số tiền nợ học phí (VNĐ)

  @Prop({ default: false })
  hasFinancialAid: boolean; // Có hỗ trợ tài chính

  // ── Thông tin gia đình ────────────────────────────────────────
  @Prop({ default: false })
  isOrphan: boolean; // Mồ côi

  @Prop({ default: false })
  isPolicyStudent: boolean; // Thuộc diện chính sách

  @Prop({ default: false })
  isInPovertyHousehold: boolean; // Hộ nghèo

  @Prop({ default: 'urban', enum: ['urban', 'rural', 'remote'] })
  residenceType: string; // Khu vực cư trú

  // ── Trạng thái ────────────────────────────────────────────────
  @Prop({
    default: 'studying',
    enum: ['studying', 'graduated', 'dropped_out', 'suspended', 'transferred', 'deferred']
  })
  status: string;

  @Prop()
  dropoutDate?: Date; // Ngày bỏ học (nếu có)

  @Prop()
  dropoutReason?: string; // Lý do bỏ học

  // ── Liên kết user account ─────────────────────────────────────
  @Prop({ type: Types.ObjectId, ref: 'User' })
  userId?: Types.ObjectId; // User account của sinh viên

  // ── Vector embedding (RAG) ───────────────────────────────────
  @Prop({ type: [Number], select: false })
  embedding?: number[]; // OpenAI embedding vector (1536 dims)

  @Prop({ default: Date.now })
  embeddingUpdatedAt?: Date;

  @Prop({ default: Date.now })
  createdAt: Date;

  @Prop({ default: Date.now })
  updatedAt: Date;
}

export const StudentSchema = SchemaFactory.createForClass(Student);

// Indexes để tối ưu query
StudentSchema.index({ studentCode: 1 });
StudentSchema.index({ classId: 1 });
StudentSchema.index({ majorId: 1 });
StudentSchema.index({ facultyId: 1 });
StudentSchema.index({ status: 1 });
StudentSchema.index({ gpa: 1 });
StudentSchema.index({ warningCount: 1 });
StudentSchema.index({ fullName: 'text', studentCode: 'text', email: 'text' });
