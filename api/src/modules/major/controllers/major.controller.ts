import { Controller, Get, Post, Put, Delete, Body, Param, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MajorService } from '../services/major.service';
import { CreateMajorDto, UpdateMajorDto, QueryMajorDto } from '../dtos/major.dto';

@ApiTags('Admin - Majors')
@ApiBearerAuth()
@Controller('admin/majors')
export class AdminMajorController {
  constructor(private readonly majorService: MajorService) {}

  @Post()
  @ApiOperation({ summary: 'Tạo ngành mới' })
  create(@Body() dto: CreateMajorDto) {
    return this.majorService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách ngành' })
  findAll(@Query() query: QueryMajorDto) {
    return this.majorService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết ngành' })
  findOne(@Param('id') id: string) {
    return this.majorService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Cập nhật ngành' })
  update(@Param('id') id: string, @Body() dto: UpdateMajorDto) {
    return this.majorService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.majorService.remove(id);
  }
}

@ApiTags('Majors')
@Controller('majors')
export class MajorController {
  constructor(private readonly majorService: MajorService) {}

  @Get()
  findAll(@Query() query: QueryMajorDto) {
    return this.majorService.findAll({ ...query, status: 'active' });
  }

  @Get('by-faculty/:facultyId')
  findByFaculty(@Param('facultyId') facultyId: string) {
    return this.majorService.findByFaculty(facultyId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.majorService.findOne(id);
  }
}
