import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { MongoDBModule } from 'src/kernel';
import { CoreQueueModule } from 'src/kernel/infras/queue';
import { FileService, VideoThumbnailService, FileQueueService } from './services';
import { FileController } from './controllers';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { RemoveFileQueueListener } from './listeners';
import { File, FileSchema } from './schemas/file.schema';

@Module({
  imports: [
    ConfigModule,
    MongoDBModule,
    CoreQueueModule,
    MongooseModule.forFeature([{ name: File.name, schema: FileSchema }]),
    forwardRef(() => AuthModule),
    forwardRef(() => UserModule)
  ],
  controllers: [FileController],
  providers: [
    FileService,
    VideoThumbnailService,
    FileQueueService,
    RemoveFileQueueListener
  ],
  exports: [FileService, VideoThumbnailService, FileQueueService]
})
export class FileModule {}
