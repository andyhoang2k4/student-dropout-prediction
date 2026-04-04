import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { RedisModule } from '@nestjs-modules/ioredis';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ScheduleModule } from '@nestjs/schedule';
import { HttpModule } from '@nestjs/axios';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { SettingModule } from './modules/settings/setting.module';
import {
  appRegisterAs,
  fileRegisterAs,
  imageRegisterAs,
  queueRegisterAs,
  redisRegisterAs,
  emailRegisterAs
} from './config';
import { FileModule } from './modules/file/file.module';
import { CoreQueueModule, MongoDBModule } from './kernel';
import { SocketModule } from './modules/websocket/socket.module';
import { EmailModule } from './modules/email/email.module';
import { BackupModule } from './modules/backup/backup.module';
// New modules
import { FacultyModule } from './modules/faculty/faculty.module';
import { MajorModule } from './modules/major/major.module';
import { ClassModule } from './modules/class/class.module';
import { StudentModule } from './modules/student/student.module';
import { AcademicRecordModule } from './modules/academic-record/academic-record.module';
import { AiConsultantModule } from './modules/ai-consultant/ai-consultant.module';
import { PredictionModule } from './modules/prediction/prediction.module';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appRegisterAs, fileRegisterAs, imageRegisterAs, queueRegisterAs, redisRegisterAs, emailRegisterAs]
    }),
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://localhost:27017/student-dropout-prediction'),
    MongoDBModule,
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
      serveRoot: '/public',
      serveStaticOptions: {
        fallthrough: false,
        index: false,
        setHeaders(res, path: string) {
          if (path.includes('avatars')) {
            res.setHeader('Cache-Control', 'public, max-age=259200');
          }
          if (path.includes('uploads')) {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Methods', 'GET');

          const ext = path.split('.').pop()?.toLowerCase();
          if (ext === 'jpg' || ext === 'jpeg') {
            res.setHeader('Content-Type', 'image/jpeg');
          } else if (ext === 'png') {
            res.setHeader('Content-Type', 'image/png');
          } else if (ext === 'gif') {
            res.setHeader('Content-Type', 'image/gif');
          } else if (ext === 'webp') {
            res.setHeader('Content-Type', 'image/webp');
          }
        }
      }
    }),
    ScheduleModule.forRoot(),
    RedisModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const redisConf = configService.get<any>('redis');
        return redisConf;
      },
      inject: [ConfigService]
    }),
    CoreQueueModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const queueConf = configService.get<any>('queue');
        return {
          redisConfig: queueConf.REDIS_QUEUE_CONFIG,
          useRedisCluster: queueConf.REDIS_QUEUE_USE_CLUSTER_MODE
        };
      },
      inject: [ConfigService]
    }),
    AuthModule,
    UserModule,
    SettingModule,
    FileModule,
    SocketModule,
    EmailModule,
    BackupModule,
    // New student management modules
    FacultyModule,
    MajorModule,
    ClassModule,
    StudentModule,
    AcademicRecordModule,
    AiConsultantModule,
    PredictionModule
  ],
  controllers: [AppController],
  providers: [AppService]
})
export class AppModule {}
