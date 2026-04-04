import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ClassRoom, ClassRoomSchema } from './schemas/class.schema';
import { ClassService } from './services/class.service';
import { AdminClassController, ClassController } from './controllers/class.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: ClassRoom.name, schema: ClassRoomSchema }])],
  controllers: [AdminClassController, ClassController],
  providers: [ClassService],
  exports: [ClassService]
})
export class ClassModule {}
