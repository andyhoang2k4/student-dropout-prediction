import { Controller, Post, Body, Param, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AiConsultantService } from '../services/ai-consultant.service';
import { VectorStoreService } from '../../../lib/rag/vector-store.service';
import { ChatWithStudentDto, IndexStudentsDto } from '../dtos/ai-consultant.dto';

@ApiTags('AI Consultant')
@ApiBearerAuth()
@Controller('ai')
export class AiConsultantController {
  constructor(
    private readonly aiService: AiConsultantService,
    private readonly vectorStore: VectorStoreService
  ) {}

  @Post('chat')
  @ApiOperation({ summary: 'Chat với AI (general hoặc về sinh viên cụ thể)' })
  async chat(@Body() dto: ChatWithStudentDto) {
    if (dto.studentId) {
      const response = await this.aiService.chatAboutStudent(dto.studentId, dto.message, dto.history || []);
      return { response, studentId: dto.studentId };
    }
    const response = await this.aiService.generalChat(dto.message, dto.history || []);
    return { response };
  }

  @Post('analyze/:studentId')
  @ApiOperation({ summary: 'Phân tích nguy cơ bỏ học AI cho sinh viên (RAG + GPT-4o)' })
  async analyzeStudent(@Param('studentId') studentId: string) {
    const result = await this.aiService.analyzeDropoutRisk(studentId);
    return result;
  }

  @Post('index')
  @ApiOperation({ summary: 'Index sinh viên vào vector store để dùng RAG' })
  async indexStudents(@Body() dto: IndexStudentsDto) {
    if (dto.studentIds?.length) {
      const results = await Promise.allSettled(dto.studentIds.map((id) => this.vectorStore.indexStudent(id)));
      const succeeded = results.filter((r) => r.status === 'fulfilled').length;
      return { indexed: succeeded, failed: results.length - succeeded };
    }
    // Index all students
    return this.vectorStore.indexAllStudents();
  }

  @Get('similar/:studentId')
  @ApiOperation({ summary: 'Tìm sinh viên tương tự (vector search)' })
  async findSimilar(@Param('studentId') studentId: string) {
    const results = await this.vectorStore.findSimilarStudents(studentId, 5);
    return results.map((r) => ({ ...r.student, similarity: r.similarity }));
  }
}
