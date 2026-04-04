import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AcademicRecord, AcademicRecordSchema } from './schemas/academic-record.schema';
import { AcademicRecordService } from './services/academic-record.service';
import { AcademicRecordController } from './controllers/academic-record.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: AcademicRecord.name, schema: AcademicRecordSchema }])],
  controllers: [AcademicRecordController],
  providers: [AcademicRecordService],
  exports: [AcademicRecordService]
})
export class AcademicRecordModule {}
