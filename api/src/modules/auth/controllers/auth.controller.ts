import { Controller, Get, Post, Body, UseGuards, Request, BadRequestException } from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { SettingService } from '../../settings/services/setting.service';
import { LoginDto, RegisterDto, GoogleLoginDto } from '../dtos/auth.dto';
import { DataResponse } from 'src/kernel/models/data-response.model';
import { AuthGuard } from '../guards/auth.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly settingService: SettingService
  ) {}

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    const result = await this.authService.login(loginDto);
    return DataResponse.ok(result);
  }

  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    const result = await this.authService.register(registerDto);
    return DataResponse.ok(result);
  }

  @Post('google')
  async loginWithGoogle(@Body() dto: GoogleLoginDto) {
    const config = await this.settingService.getGoogleOAuthConfig();
    if (!config.enabled || !config.clientId) {
      throw new BadRequestException('Đăng nhập bằng Google chưa được bật');
    }
    const result = await this.authService.loginWithGoogle(dto.idToken);
    return DataResponse.ok(result);
  }

  @UseGuards(AuthGuard)
  @Get('me')
  async me(@Request() req: any) {
    return DataResponse.ok(req.user);
  }

  @Post('logout')
  async logout() {
    return DataResponse.ok({ message: 'Logged out successfully' });
  }
}

