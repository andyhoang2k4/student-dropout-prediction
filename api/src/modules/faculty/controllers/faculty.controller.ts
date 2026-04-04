import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FacultyService } from '../services/faculty.service';
import { CreateFacultyDto, UpdateFacultyDto, QueryFacultyDto } from '../dtos/faculty.dto';

@ApiTags('Admin - Faculties')
@ApiBearerAuth()
@Controller('admin/faculties')
export class AdminFacultyController {
  constructor(private readonly facultyService: FacultyService) {}

  @Post()
  @ApiOperation({ summary: 'Tạo khoa mới' })
  create(@Body() dto: CreateFacultyDto) {
    return this.facultyService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách khoa' })
  findAll(@Query() query: QueryFacultyDto) {
    return this.facultyService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy chi tiết khoa' })
  findOne(@Param('id') id: string) {
    return this.facultyService.findOne(id);
  }

  @Get(':id/stats')
  @ApiOperation({ summary: 'Thống kê khoa' })
  getStats(@Param('id') id: string) {
    return this.facultyService.getStats(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Cập nhật khoa' })
  update(@Param('id') id: string, @Body() dto: UpdateFacultyDto) {
    return this.facultyService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa khoa (soft delete)' })
  remove(@Param('id') id: string) {
    return this.facultyService.remove(id);
  }
}

@ApiTags('Faculties')
@Controller('faculties')
export class FacultyController {
  constructor(private readonly facultyService: FacultyService) {}

  @Get()
  findAll(@Query() query: QueryFacultyDto) {
    return this.facultyService.findAll({ ...query, status: 'active' });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.facultyService.findOne(id);
  }
}
