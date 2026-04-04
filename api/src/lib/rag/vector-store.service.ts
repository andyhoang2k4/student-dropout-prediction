import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Student } from '../../modules/student/schemas/student.schema';
import { EmbeddingService } from './embedding.service';

export interface VectorSearchResult {
  student: any;
  similarity: number;
}

@Injectable()
export class VectorStoreService {
  private readonly logger = new Logger(VectorStoreService.name);

  constructor(
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    private readonly embeddingService: EmbeddingService
  ) {}

  /**
   * Tạo và lưu embedding cho một sinh viên
   */
  async indexStudent(studentId: string): Promise<void> {
    const student = await this.studentModel
      .findById(studentId)
      .populate('classId', 'name code')
      .populate('majorId', 'name code')
      .populate('facultyId', 'name code');

    if (!student) return;

    const text = this.embeddingService.buildStudentText(student);
    const embedding = await this.embeddingService.createEmbedding(text);

    await this.studentModel.findByIdAndUpdate(studentId, {
      embedding,
      embeddingUpdatedAt: new Date()
    });

    this.logger.log(`Indexed student: ${student.studentCode}`);
  }

  /**
   * Index toàn bộ sinh viên (batch)
   */
  async indexAllStudents(batchSize = 20): Promise<{ indexed: number; failed: number }> {
    let indexed = 0;
    let failed = 0;
    let skip = 0;

    while (true) {
      const students = await this.studentModel
        .find({ status: 'studying' })
        .populate('classId', 'name code')
        .populate('majorId', 'name code')
        .populate('facultyId', 'name code')
        .skip(skip)
        .limit(batchSize);

      if (students.length === 0) break;

      const texts = students.map((s) => this.embeddingService.buildStudentText(s));

      try {
        const embeddings = await this.embeddingService.createBatchEmbeddings(texts);

        const bulkOps = students.map((s, i) => ({
          updateOne: {
            filter: { _id: s._id },
            update: { embedding: embeddings[i], embeddingUpdatedAt: new Date() }
          }
        }));

        await this.studentModel.bulkWrite(bulkOps);
        indexed += students.length;
      } catch (err) {
        this.logger.error(`Batch indexing failed at skip=${skip}:`, err);
        failed += students.length;
      }

      skip += batchSize;
    }

    return { indexed, failed };
  }

  /**
   * Tìm kiếm sinh viên tương tự theo cosine similarity (local)
   * Dùng khi không có MongoDB Atlas Vector Search
   */
  async similaritySearch(queryEmbedding: number[], topK = 5, filter: any = {}): Promise<VectorSearchResult[]> {
    // Lấy tất cả students có embedding (trong thực tế nên dùng Atlas Vector Search)
    const students = await this.studentModel
      .find({ ...filter, embedding: { $exists: true, $ne: [] } })
      .populate('classId', 'name code')
      .populate('majorId', 'name code')
      .populate('facultyId', 'name code')
      .select('+embedding') // Include embedding field
      .limit(500); // Safety limit

    if (students.length === 0) return [];

    const results: VectorSearchResult[] = students
      .map((student) => ({
        student,
        similarity: this.embeddingService.cosineSimilarity(queryEmbedding, student.embedding || [])
      }))
      .filter((r) => r.similarity > 0)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK)
      .map((r) => ({
        student: { ...r.student.toObject(), embedding: undefined }, // Remove embedding from response
        similarity: r.similarity
      }));

    return results;
  }

  /**
   * Tìm sinh viên tương tự với một sinh viên cụ thể
   */
  async findSimilarStudents(studentId: string, topK = 5): Promise<VectorSearchResult[]> {
    const student = await this.studentModel.findById(studentId).select('+embedding');
    if (!student || !student.embedding?.length) {
      // Generate embedding on-the-fly if not exists
      await this.indexStudent(studentId);
      const refreshed = await this.studentModel.findById(studentId).select('+embedding');
      if (!refreshed?.embedding?.length) return [];
      return this.similaritySearch(refreshed.embedding, topK + 1, { _id: { $ne: studentId } });
    }
    return this.similaritySearch(student.embedding, topK + 1, { _id: { $ne: studentId } });
  }
}
