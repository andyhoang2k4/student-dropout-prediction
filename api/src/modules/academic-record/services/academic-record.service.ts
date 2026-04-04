import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AcademicRecord } from '../schemas/academic-record.schema';

@Injectable()
export class AcademicRecordService {
  constructor(@InjectModel(AcademicRecord.name) private readonly recordModel: Model<AcademicRecord>) {}

  async upsert(studentId: string, semester: number, academicYear: string, data: Partial<AcademicRecord>) {
    return this.recordModel.findOneAndUpdate(
      { studentId, semester, academicYear },
      { ...data, studentId, semester, academicYear },
      { upsert: true, new: true }
    );
  }

  async findByStudent(studentId: string): Promise<AcademicRecord[]> {
    return this.recordModel.find({ studentId }).sort({ academicYear: -1, semester: -1 });
  }

  async findOne(studentId: string, semester: number, academicYear: string) {
    const record = await this.recordModel.findOne({ studentId, semester, academicYear });
    if (!record) throw new NotFoundException('Academic record not found');
    return record;
  }

  async getStudentSummary(studentId: string) {
    const records = await this.recordModel.find({ studentId }).sort({ academicYear: 1, semester: 1 });
    const totalCredits = records.reduce((s, r) => s + r.earnedCredits, 0);
    const avgGpa = records.length > 0 ? records.reduce((s, r) => s + r.semesterGpa, 0) / records.length : 0;
    const totalWarnings = records.filter((r) => r.hasAcademicWarning).length;

    return { records, summary: { totalCredits, avgGpa: +avgGpa.toFixed(2), totalWarnings } };
  }
}
