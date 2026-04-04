import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ collection: 'faculties', timestamps: true })
export class Faculty extends Document {
  @Prop({ required: true, unique: true })
  code: string; // Mã khoa (VD: CNTT, KT, NN)

  @Prop({ required: true })
  name: string; // Tên khoa

  @Prop()
  description?: string;

  @Prop({ default: 'active', enum: ['active', 'inactive'] })
  status: string;

  @Prop({ default: Date.now })
  createdAt: Date;

  @Prop({ default: Date.now })
  updatedAt: Date;
}

export const FacultySchema = SchemaFactory.createForClass(Faculty);
