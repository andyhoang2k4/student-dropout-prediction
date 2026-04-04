import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'users', timestamps: true })
export class User extends Document {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, lowercase: true, unique: true })
  email: string;

  @Prop({ required: true, lowercase: true, unique: true })
  username: string;

  @Prop({ default: 'student', enum: ['admin', 'student'] })
  role: string;

  @Prop({ type: Types.ObjectId, ref: 'Student' })
  studentId?: Types.ObjectId;

  @Prop({ default: 'active', enum: ['active', 'inactive', 'deleted'] })
  status: string;

  @Prop({ type: Types.ObjectId, ref: 'files' })
  avatarId?: Types.ObjectId;

  @Prop()
  phone?: string;

  @Prop({ default: Date.now })
  createdAt: Date;

  @Prop({ default: Date.now })
  updatedAt: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
