import { Module, Global } from '@nestjs/common';
import { EmailService } from './email.service';
import { SettingModule } from '../settings/setting.module';

@Global()
@Module({
  imports: [SettingModule],
  providers: [EmailService],
  exports: [EmailService]
})
export class EmailModule {}
