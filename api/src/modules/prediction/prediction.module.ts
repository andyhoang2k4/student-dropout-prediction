import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HttpModule } from '@nestjs/axios';
import { Student, StudentSchema } from '../student/schemas/student.schema';
import { ClassRoom, ClassRoomSchema } from '../class/schemas/class.schema';
import { PredictionResult, PredictionResultSchema } from './schemas/prediction-result.schema';
import { PredictionService } from './services/prediction.service';
import { PredictionController } from './controllers/prediction.controller';
import { AiConsultantModule } from '../ai-consultant/ai-consultant.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Student.name, schema: StudentSchema },
      { name: ClassRoom.name, schema: ClassRoomSchema },
      { name: PredictionResult.name, schema: PredictionResultSchema }
    ]),
    HttpModule,
    AiConsultantModule
  ],
  controllers: [PredictionController],
  providers: [PredictionService],
  exports: [PredictionService]
})
export class PredictionModule {}
