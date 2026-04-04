import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'classes', timestamps: true })
export class ClassRoom extends Document {
  @Prop({ required: true, unique: true })
  code: string; // Mã lớp (VD: CNTT2021A)

  @Prop({ required: true })
  name: string; // Tên lớp

  @Prop({ type: Types.ObjectId, ref: 'Major', required: true })
  majorId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Faculty', required: true })
  facultyId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  advisorId?: Types.ObjectId; // Giáo viên chủ nhiệm

  @Prop({ required: true })
  academicYear: string; // Năm học (VD: 2021-2025)

  @Prop({ required: true })
  startYear: number; // Năm nhập học

  @Prop()
  endYear?: number; // Năm tốt nghiệp dự kiến

  @Prop({ default: 0 })
  totalStudents: number;

  @Prop({ default: 'active', enum: ['active', 'graduated', 'inactive'] })
  status: string;

  @Prop({ default: Date.now })
  createdAt: Date;

  @Prop({ default: Date.now })
  updatedAt: Date;
}

export const ClassRoomSchema = SchemaFactory.createForClass(ClassRoom);
