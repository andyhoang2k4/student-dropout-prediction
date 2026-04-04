import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserController, AdminUserController } from './controllers';
import { UserService, AdminUserService } from './services';
import { User, UserSchema } from './schemas/user.schema';
import { Auth, AuthSchema } from '../auth/schemas/auth.schema';
import { FileModule } from '../file/file.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Auth.name, schema: AuthSchema }
    ]),
    forwardRef(() => FileModule),
    forwardRef(() => AuthModule)
  ],
  controllers: [UserController, AdminUserController],
  providers: [UserService, AdminUserService],
  exports: [UserService, AdminUserService]
})
export class UserModule {}
