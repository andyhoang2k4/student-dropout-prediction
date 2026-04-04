import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Faculty, FacultySchema } from './schemas/faculty.schema';
import { FacultyService } from './services/faculty.service';
import { AdminFacultyController, FacultyController } from './controllers/faculty.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: Faculty.name, schema: FacultySchema }])],
  controllers: [AdminFacultyController, FacultyController],
  providers: [FacultyService],
  exports: [FacultyService]
})
export class FacultyModule {}
