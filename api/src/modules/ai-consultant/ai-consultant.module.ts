import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Student, StudentSchema } from '../student/schemas/student.schema';
import { ClassRoom, ClassRoomSchema } from '../class/schemas/class.schema';
import { AiConsultantService } from './services/ai-consultant.service';
import { AiConsultantController } from './controllers/ai-consultant.controller';
import { EmbeddingService } from '../../lib/rag/embedding.service';
import { VectorStoreService } from '../../lib/rag/vector-store.service';
import { SettingModule } from '../settings/setting.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Student.name, schema: StudentSchema },
      { name: ClassRoom.name, schema: ClassRoomSchema }
    ]),
    SettingModule
  ],
  controllers: [AiConsultantController],
  providers: [AiConsultantService, EmbeddingService, VectorStoreService],
  exports: [AiConsultantService, EmbeddingService, VectorStoreService]
})
export class AiConsultantModule {}
