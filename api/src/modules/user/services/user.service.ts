import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../schemas/user.schema';
import { UpdateUserDto } from '../dtos/user.dto';

@Injectable()
export class UserService {
  constructor(@InjectModel(User.name) private userModel: Model<User>) {}

  async findById(id: string) {
    const user = await this.userModel.findById(id);
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }
    return user;
  }

  async findByEmail(email: string) {
    return this.userModel.findOne({ email: email.toLowerCase() });
  }

  async findByUsername(username: string) {
    return this.userModel.findOne({ username: username.toLowerCase() });
  }

  async findByEmailOrUsername(identifier: string) {
    const lowerIdentifier = identifier.toLowerCase();
    return this.userModel.findOne({
      $or: [{ email: lowerIdentifier }, { username: lowerIdentifier }]
    });
  }

  async create(data: Partial<User>) {
    // Kiểm tra email đã tồn tại
    if (data.email) {
      const existingEmail = await this.findByEmail(data.email);
      if (existingEmail) {
        throw new BadRequestException('Email đã được sử dụng');
      }
    }

    // Kiểm tra username đã tồn tại
    if (data.username) {
      const existingUsername = await this.findByUsername(data.username);
      if (existingUsername) {
        throw new BadRequestException('Username đã được sử dụng');
      }
    }

    return this.userModel.create({
      ...data,
      email: data.email?.toLowerCase(),
      username: data.username?.toLowerCase()
    });
  }

  async update(id: string, updateDto: UpdateUserDto) {
    // Kiểm tra email đã tồn tại (nếu đang cập nhật email)
    if (updateDto.email) {
      const existingEmail = await this.userModel.findOne({
        email: updateDto.email.toLowerCase(),
        _id: { $ne: id }
      });
      if (existingEmail) {
        throw new BadRequestException('Email đã được sử dụng');
      }
    }

    // Kiểm tra username đã tồn tại (nếu đang cập nhật username)
    if (updateDto.username) {
      const existingUsername = await this.userModel.findOne({
        username: updateDto.username.toLowerCase(),
        _id: { $ne: id }
      });
      if (existingUsername) {
        throw new BadRequestException('Username đã được sử dụng');
      }
    }

    const updateData: any = { ...updateDto, updatedAt: new Date() };
    if (updateDto.email) {
      updateData.email = updateDto.email.toLowerCase();
    }
    if (updateDto.username) {
      updateData.username = updateDto.username.toLowerCase();
    }
    if ('avatarId' in updateDto && updateDto.avatarId === '') {
      delete updateData.avatarId;
      updateData.$unset = { ...(updateData.$unset || {}), avatarId: 1 };
    }

    const user = await this.userModel.findByIdAndUpdate(id, updateData, { new: true });
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }
    return user;
  }
}
