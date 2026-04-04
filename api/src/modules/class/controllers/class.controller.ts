import { Controller, Get, Post, Put, Delete, Body, Param, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ClassService } from '../services/class.service';
import { CreateClassDto, UpdateClassDto, QueryClassDto } from '../dtos/class.dto';

@ApiTags('Admin - Classes')
@ApiBearerAuth()
@Controller('admin/classes')
export class AdminClassController {
  constructor(private readonly classService: ClassService) {}

  @Post()
  @ApiOperation({ summary: 'Tạo lớp học mới' })
  create(@Body() dto: CreateClassDto) {
    return this.classService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách lớp học' })
  findAll(@Query() query: QueryClassDto) {
    return this.classService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết lớp học' })
  findOne(@Param('id') id: string) {
    return this.classService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Cập nhật lớp học' })
  update(@Param('id') id: string, @Body() dto: UpdateClassDto) {
    return this.classService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.classService.remove(id);
  }
}

@ApiTags('Classes')
@Controller('classes')
export class ClassController {
  constructor(private readonly classService: ClassService) {}

  @Get()
  findAll(@Query() query: QueryClassDto) {
    return this.classService.findAll({ ...query, status: 'active' });
  }

  @Get('by-major/:majorId')
  findByMajor(@Param('majorId') majorId: string) {
    return this.classService.findByMajor(majorId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.classService.findOne(id);
  }
}
