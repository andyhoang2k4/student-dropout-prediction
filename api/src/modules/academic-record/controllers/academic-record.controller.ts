import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AcademicRecordService } from '../services/academic-record.service';

@ApiTags('Academic Records')
@ApiBearerAuth()
@Controller('academic-records')
export class AcademicRecordController {
  constructor(private readonly recordService: AcademicRecordService) {}

  @Post('upsert')
  @ApiOperation({ summary: 'Tạo hoặc cập nhật kết quả học kỳ' })
  upsert(
    @Body() body: { studentId: string; semester: number; academicYear: string; data: any }
  ) {
    return this.recordService.upsert(body.studentId, body.semester, body.academicYear, body.data);
  }

  @Get('student/:studentId')
  @ApiOperation({ summary: 'Kết quả học tập tất cả kỳ của sinh viên' })
  findByStudent(@Param('studentId') studentId: string) {
    return this.recordService.findByStudent(studentId);
  }

  @Get('student/:studentId/summary')
  @ApiOperation({ summary: 'Tóm tắt học tập của sinh viên' })
  getSummary(@Param('studentId') studentId: string) {
    return this.recordService.getStudentSummary(studentId);
  }
}
