import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'majors', timestamps: true })
export class Major extends Document {
  @Prop({ required: true, unique: true })
  code: string; // Mã ngành (VD: CNTT01, KT02)

  @Prop({ required: true })
  name: string; // Tên ngành

  @Prop({ type: Types.ObjectId, ref: 'Faculty', required: true })
  facultyId: Types.ObjectId; // Thuộc khoa nào

  @Prop()
  description?: string;

  @Prop({ default: 4 })
  durationYears: number; // Số năm đào tạo

  @Prop({ default: 'active', enum: ['active', 'inactive'] })
  status: string;

  @Prop({ default: Date.now })
  createdAt: Date;

  @Prop({ default: Date.now })
  updatedAt: Date;
}

export const MajorSchema = SchemaFactory.createForClass(Major);
