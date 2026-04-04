import { Controller, Post, Get, Param, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PredictionService } from '../services/prediction.service';
import { IsArray, IsMongoId, IsOptional } from 'class-validator';

class BatchPredictDto {
  @IsArray()
  @IsMongoId({ each: true })
  studentIds: string[];
}

@ApiTags('Prediction')
@ApiBearerAuth()
@Controller('prediction')
export class PredictionController {
  constructor(private readonly predictionService: PredictionService) {}

  @Post('predict/:studentId')
  @ApiOperation({ summary: 'Dự đoán nguy cơ bỏ học cho một sinh viên' })
  predict(@Param('studentId') studentId: string) {
    return this.predictionService.predictForStudent(studentId);
  }

  @Post('batch')
  @ApiOperation({ summary: 'Dự đoán hàng loạt sinh viên' })
  batchPredict(@Body() dto: BatchPredictDto) {
    return this.predictionService.batchPredict(dto.studentIds);
  }

  @Get('history/:studentId')
  @ApiOperation({ summary: 'Lịch sử dự đoán của sinh viên' })
  getHistory(@Param('studentId') studentId: string, @Query('limit') limit: number) {
    return this.predictionService.getHistory(studentId, limit);
  }

  @Get('latest/:studentId')
  @ApiOperation({ summary: 'Kết quả dự đoán mới nhất' })
  getLatest(@Param('studentId') studentId: string) {
    return this.predictionService.getLatest(studentId);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Dashboard thống kê dự đoán toàn trường' })
  getDashboard() {
    return this.predictionService.getDashboardStats();
  }
}
