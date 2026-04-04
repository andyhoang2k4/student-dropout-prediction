import {
  Controller, Get, Post, Put, Delete, Body, Param,
  Query, HttpCode, HttpStatus, Headers
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { StudentService } from '../services/student.service';
import { CreateStudentDto, UpdateStudentDto, QueryStudentDto, BulkGenerateDto } from '../dtos/student.dto';

@ApiTags('Admin - Students')
@ApiBearerAuth()
@Controller('admin/students')
export class AdminStudentController {
  constructor(private readonly studentService: StudentService) {}

  @Post()
  @ApiOperation({ summary: 'Thêm sinh viên mới (thủ công, tự tạo tài khoản)' })
  create(@Body() dto: CreateStudentDto) {
    return this.studentService.create(dto);
  }

  @Post('bulk-generate')
  @ApiOperation({ summary: 'Tạo hàng loạt sinh viên ngẫu nhiên kèm tài khoản' })
  bulkGenerate(@Body() dto: BulkGenerateDto) {
    return this.studentService.bulkGenerate(dto);
  }

  @Post('import-csv')
  @ApiOperation({ summary: 'Import sinh viên từ CSV rows' })
  importCSV(@Body('rows') rows: any[]) {
    return this.studentService.importFromCSV(rows);
  }

  @Get()
  @ApiOperation({ summary: 'Danh sách sinh viên (có filter, search, pagination)' })
  findAll(@Query() query: QueryStudentDto) {
    return this.studentService.findAll(query);
  }

  @Get('stats/overview')
  @ApiOperation({ summary: 'Thống kê tổng quan sinh viên' })
  getStats() {
    return this.studentService.getDropoutStats();
  }

  @Get('stats/risk-distribution')
  @ApiOperation({ summary: 'Phân bố nguy cơ bỏ học' })
  getRiskDistribution() {
    return this.studentService.getRiskDistribution();
  }

  @Get('high-risk')
  @ApiOperation({ summary: 'Danh sách sinh viên nguy cơ cao' })
  getHighRisk(@Query('limit') limit: number) {
    return this.studentService.findHighRiskStudents(limit);
  }

  @Get('code/:studentCode')
  @ApiOperation({ summary: 'Tìm sinh viên theo mã số' })
  findByCode(@Param('studentCode') studentCode: string) {
    return this.studentService.findByStudentCode(studentCode);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết sinh viên' })
  findOne(@Param('id') id: string) {
    return this.studentService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Cập nhật thông tin sinh viên' })
  update(@Param('id') id: string, @Body() dto: UpdateStudentDto) {
    return this.studentService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa sinh viên (soft)' })
  remove(@Param('id') id: string) {
    return this.studentService.remove(id);
  }
}

@ApiTags('Students')
@Controller('students')
export class StudentController {
  constructor(private readonly studentService: StudentService) {}

  @Get('me')
  @ApiOperation({ summary: 'Thông tin cá nhân sinh viên đang đăng nhập' })
  async getMyProfile(
    @Query('userId') queryUserId: string,
    @Headers('x-user-id') headerUserId: string
  ) {
    const userId = queryUserId || headerUserId;
    if (!userId) return null;
    return this.studentService.findByUserId(userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.studentService.findOne(id);
  }
}
