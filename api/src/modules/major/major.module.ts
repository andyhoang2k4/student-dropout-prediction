import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Major, MajorSchema } from './schemas/major.schema';
import { MajorService } from './services/major.service';
import { AdminMajorController, MajorController } from './controllers/major.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: Major.name, schema: MajorSchema }])],
  controllers: [AdminMajorController, MajorController],
  providers: [MajorService],
  exports: [MajorService]
})
export class MajorModule {}
