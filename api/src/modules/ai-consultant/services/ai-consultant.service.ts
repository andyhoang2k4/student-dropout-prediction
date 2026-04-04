import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Student } from '../../student/schemas/student.schema';
import { EmbeddingService } from '../../../lib/rag/embedding.service';
import { VectorStoreService } from '../../../lib/rag/vector-store.service';
import { SettingService } from '../../settings/services/setting.service';

const SYSTEM_PROMPT = `Bạn là một chuyên gia tư vấn học vụ tại trường đại học, chuyên phân tích nguy cơ bỏ học của sinh viên.

Nhiệm vụ của bạn:
1. Phân tích dữ liệu học tập của sinh viên một cách chính xác và khách quan
2. Xác định các yếu tố nguy cơ bỏ học chính
3. Đưa ra các khuyến nghị can thiệp cụ thể và khả thi
4. So sánh với các sinh viên tương tự (nếu có context)
5. Ưu tiên hành động theo mức độ khẩn cấp

Phong cách trả lời:
- Viết như một người tư vấn thật sự đang nói chuyện trực tiếp, tự nhiên và thân thiện
- Tuyệt đối KHÔNG dùng các ký tự định dạng Markdown như **, *, ##, ###, ---, >, hoặc bất kỳ ký tự đặc biệt nào
- Không dùng gạch đầu dòng (-) hay đánh số (1. 2. 3.) một cách cứng nhắc — hãy viết thành đoạn văn liền mạch
- Dùng số liệu cụ thể khi đề cập
- Trả lời bằng tiếng Việt, giọng điệu như đang trao đổi với đồng nghiệp hoặc sinh viên
- Nếu cần liệt kê thì tách thành các câu riêng biệt trong đoạn văn, không dùng bullet points

Lưu ý: Chỉ dựa vào thông tin được cung cấp trong context, không bịa đặt thông tin.`;

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AnalysisResult {
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  riskScore: number; // 0-100
  mainRiskFactors: string[];
  recommendations: string[];
  analysis: string;
  similarStudentsContext?: string;
}

@Injectable()
export class AiConsultantService {
  private readonly logger = new Logger(AiConsultantService.name);

  constructor(
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    private readonly embeddingService: EmbeddingService,
    private readonly vectorStoreService: VectorStoreService,
    private readonly settingService: SettingService
  ) {}

  /** Lấy OpenAI client với config mới nhất từ DB */
  private async getOpenAI(): Promise<{ client: OpenAI; config: Awaited<ReturnType<SettingService['getAiConfig']>> }> {
    const config = await this.settingService.getAiConfig();
    if (!config.openaiApiKey) {
      throw new Error('OpenAI API Key chưa được cấu hình. Vào Admin → Settings → AI & ML để thêm key.');
    }
    const client = new OpenAI({ apiKey: config.openaiApiKey });
    return { client, config };
  }

  /**
   * Chat với AI về sinh viên cụ thể (RAG-powered)
   */
  async chatAboutStudent(
    studentId: string,
    userMessage: string,
    conversationHistory: ChatMessage[] = []
  ): Promise<string> {
    // 1. Load student data
    const student = await this.studentModel
      .findById(studentId)
      .populate('classId', 'name code')
      .populate('majorId', 'name code')
      .populate('facultyId', 'name code')
      .select('-embedding');

    if (!student) throw new Error('Student not found');

    // 2. Vector search - tìm SV tương tự để làm context
    const similarStudents = await this.vectorStoreService.findSimilarStudents(studentId, 3);

    // 3. Build context
    const studentContext = this.embeddingService.buildStudentText(student);
    const similarContext = similarStudents.length
      ? `\n\nSinh viên tương tự trong cơ sở dữ liệu:\n` +
        similarStudents
          .map(
            (s, i) =>
              `[SV${i + 1}] (Độ tương đồng: ${(s.similarity * 100).toFixed(1)}%)\n` +
              `  - ${s.student.fullName} (${s.student.studentCode})\n` +
              `  - GPA: ${s.student.gpa}, Cảnh báo: ${s.student.warningCount}, Trạng thái: ${s.student.status}`
          )
          .join('\n')
      : '';

    const systemWithContext = `${SYSTEM_PROMPT}

---
THÔNG TIN SINH VIÊN ĐANG PHÂN TÍCH:
${studentContext}
${similarContext}
---`;

    // 4. Build messages
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemWithContext },
      ...conversationHistory.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: userMessage }
    ];

    // 5. Call GPT model from settings
    const { client, config } = await this.getOpenAI();
    const response = await client.chat.completions.create({
      model: config.chatModel,
      messages,
      temperature: config.temperature,
      max_tokens: config.maxTokens
    });

    return response.choices[0].message.content || '';
  }

  /**
   * Phân tích toàn diện nguy cơ bỏ học (trả về structured data)
   */
  async analyzeDropoutRisk(studentId: string): Promise<AnalysisResult> {
    const student = await this.studentModel
      .findById(studentId)
      .populate('classId', 'name code')
      .populate('majorId', 'name code')
      .populate('facultyId', 'name code')
      .select('-embedding');

    if (!student) throw new Error('Student not found');

    // Tìm SV bỏ học tương tự để học từ pattern
    const droppedOutSimilar = await this.vectorStoreService.similaritySearch(
      await this.embeddingService
        .createEmbedding(this.embeddingService.buildStudentText(student))
        .catch(() => []),
      3,
      { status: 'dropped_out' }
    );

    const studentText = this.embeddingService.buildStudentText(student);
    const droppedContext =
      droppedOutSimilar.length > 0
        ? `\nSinh viên đã bỏ học có đặc điểm tương tự:\n` +
          droppedOutSimilar
            .map(
              (s) =>
                `- ${s.student.fullName}: GPA=${s.student.gpa}, Cảnh báo=${s.student.warningCount}, Lý do: ${s.student.dropoutReason || 'Không rõ'}`
            )
            .join('\n')
        : '';

    const analysisPrompt = `Phân tích nguy cơ bỏ học cho sinh viên sau và trả về JSON:

THÔNG TIN SINH VIÊN:
${studentText}
${droppedContext}

Hãy phân tích và trả về JSON với format sau (CHỈ trả JSON, không kèm text):
{
  "riskScore": <số từ 0-100, 100 là nguy cơ cao nhất>,
  "riskLevel": <"low"|"medium"|"high"|"critical">,
  "mainRiskFactors": [<list các yếu tố nguy cơ chính, tối đa 5>],
  "recommendations": [<list gợi ý can thiệp cụ thể, tối đa 5>],
  "analysis": "<phân tích chi tiết bằng tiếng Việt, 200-300 từ>"
}`;

    const { client, config } = await this.getOpenAI();
    const response = await client.chat.completions.create({
      model: config.chatModel,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: analysisPrompt }
      ],
      temperature: 0.2, // structured output needs low temperature
      max_tokens: config.maxTokens,
      response_format: { type: 'json_object' }
    });

    const content = response.choices[0].message.content || '{}';
    const parsed = JSON.parse(content);

    return {
      riskScore: Math.min(100, Math.max(0, parsed.riskScore || 0)),
      riskLevel: parsed.riskLevel || 'low',
      mainRiskFactors: parsed.mainRiskFactors || [],
      recommendations: parsed.recommendations || [],
      analysis: parsed.analysis || '',
      similarStudentsContext: droppedContext
    };
  }

  /**
   * General chat (không cần student context)
   */
  async generalChat(userMessage: string, conversationHistory: ChatMessage[] = []): Promise<string> {
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...conversationHistory.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: userMessage }
    ];

    const { client, config } = await this.getOpenAI();
    const response = await client.chat.completions.create({
      model: config.chatModel,
      messages,
      temperature: config.temperature,
      max_tokens: config.maxTokens
    });

    return response.choices[0].message.content || '';
  }
}
