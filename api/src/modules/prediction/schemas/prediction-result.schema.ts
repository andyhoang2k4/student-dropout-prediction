import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ _id: false })
export class FeatureImportance {
  @Prop()
  feature: string;

  @Prop()
  value: number;

  @Prop()
  importance: number; // SHAP value
}

@Schema({ collection: 'prediction_results', timestamps: true })
export class PredictionResult extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true })
  studentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  predictedBy?: Types.ObjectId; // Admin/Teacher thực hiện

  // ── Kết quả dự đoán ───────────────────────────────────────────
  @Prop({ required: true, min: 0, max: 1 })
  dropoutProbability: number; // Xác suất bỏ học (0-1)

  @Prop({ required: true, min: 0, max: 100 })
  riskScore: number; // Risk score (0-100)

  @Prop({ required: true, enum: ['low', 'medium', 'high', 'critical'] })
  riskLevel: string; // Mức độ nguy cơ

  @Prop()
  prediction: boolean; // true = có nguy cơ bỏ học

  // ── Giải thích kết quả (SHAP values) ─────────────────────────
  @Prop({ type: [FeatureImportance], default: [] })
  featureImportances: FeatureImportance[];

  @Prop([String])
  mainRiskFactors: string[]; // Các yếu tố rủi ro chính

  @Prop([String])
  recommendations: string[]; // Gợi ý can thiệp

  // ── Dữ liệu đầu vào tại thời điểm predict ───────────────────
  @Prop({ type: Object })
  inputSnapshot: Record<string, any>; // Snapshot data sinh viên lúc predict

  // ── Model info ───────────────────────────────────────────────
  @Prop({ default: 'xgboost_v1' })
  modelVersion: string;

  @Prop({ default: 'ml_service', enum: ['ml_service', 'rule_based', 'manual'] })
  predictionSource: string;

  // ── AI Analysis ──────────────────────────────────────────────
  @Prop()
  aiAnalysis?: string; // Phân tích từ GPT-4o

  @Prop({ default: Date.now })
  createdAt: Date;

  @Prop({ default: Date.now })
  updatedAt: Date;
}

export const PredictionResultSchema = SchemaFactory.createForClass(PredictionResult);
PredictionResultSchema.index({ studentId: 1, createdAt: -1 });
PredictionResultSchema.index({ riskLevel: 1 });
PredictionResultSchema.index({ riskScore: -1 });
