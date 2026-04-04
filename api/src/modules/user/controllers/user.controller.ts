import { Controller, Get, Put, Body, Param, UseGuards, Request, ForbiddenException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UserService } from '../services/user.service';
import { UpdateProfileDto, UpdateUserDto } from '../dtos/user.dto';
import { DataResponse } from 'src/kernel/models/data-response.model';
import { AuthGuard } from 'src/modules/auth/guards/auth.guard';
import { Auth } from 'src/modules/auth/schemas/auth.schema';
import { encryptPassword, generateSalt } from 'src/kernel/helpers/string.helper';

@Controller('users')
export class UserController {
  constructor(
    private readonly userService: UserService,
    @InjectModel(Auth.name) private readonly authModel: Model<Auth>
  ) {}

  @Put('me')
  @UseGuards(AuthGuard)
  async updateMe(@Request() req: any, @Body() dto: UpdateProfileDto) {
    const id = req.user._id.toString();
    const user = await this.userService.update(id, dto as UpdateUserDto);
    return DataResponse.ok(user);
  }

  @Put('me/change-password')
  @UseGuards(AuthGuard)
  async changeMyPassword(
    @Request() req: any,
    @Body('oldPassword') oldPassword: string,
    @Body('newPassword') newPassword: string
  ) {
    if (!oldPassword || !newPassword || newPassword.length < 6) {
      throw new BadRequestException('Dữ liệu không hợp lệ');
    }
    const userId = req.user._id.toString();
    const auth = await this.authModel.findOne({ userId });
    if (!auth) throw new UnauthorizedException('Tài khoản không có mật khẩu');
    if (auth.password !== encryptPassword(oldPassword, auth.salt)) {
      throw new UnauthorizedException('Mật khẩu hiện tại không đúng');
    }
    const salt = generateSalt();
    await this.authModel.updateOne({ userId }, { password: encryptPassword(newPassword, salt), salt });
    return DataResponse.ok({ message: 'Mật khẩu đã được cập nhật' });
  }

  @Get(':id')
  @UseGuards(AuthGuard)
  async findById(@Param('id') id: string, @Request() req: any) {
    const requesterId = req.user._id.toString();
    if (req.user.role !== 'admin' && requesterId !== id) {
      throw new ForbiddenException('Không có quyền xem người dùng này');
    }
    const user = await this.userService.findById(id);
    return DataResponse.ok(user);
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  async update(@Param('id') id: string, @Body() updateDto: UpdateUserDto, @Request() req: any) {
    const requesterId = req.user._id.toString();
    if (req.user.role !== 'admin' && requesterId !== id) {
      throw new ForbiddenException('Không có quyền cập nhật người dùng này');
    }
    const user = await this.userService.update(id, updateDto);
    return DataResponse.ok(user);
  }
}

