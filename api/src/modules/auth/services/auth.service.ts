import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import axios from 'axios';
import { Auth } from '../schemas/auth.schema';
import { LoginDto, RegisterDto } from '../dtos/auth.dto';
import { UserService } from '../../user/services/user.service';
import { encryptPassword, generateSalt } from 'src/kernel/helpers/string.helper';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(Auth.name) private authModel: Model<Auth>,
    private jwtService: JwtService,
    private userService: UserService
  ) {}

  async login(loginDto: LoginDto) {
    const { email, username, password } = loginDto;

    if (!email && !username) {
      throw new BadRequestException('Email hoặc username là bắt buộc');
    }

    // Tìm auth bằng email hoặc username
    const query = email
      ? { email: email.toLowerCase() }
      : { username: username.toLowerCase() };

    const auth = await this.authModel.findOne(query);
    if (!auth) {
      throw new UnauthorizedException('Thông tin đăng nhập không chính xác');
    }

    if (auth.provider === 'google') {
      throw new UnauthorizedException('Tài khoản này đăng ký bằng Google. Vui lòng đăng nhập bằng Google.');
    }

    const encryptedPassword = encryptPassword(password, auth.salt);
    if (encryptedPassword !== auth.password) {
      throw new UnauthorizedException('Thông tin đăng nhập không chính xác');
    }

    const user = await this.userService.findById(auth.userId.toString());
    if (!user || user.status !== 'active') {
      throw new UnauthorizedException('Tài khoản không hoạt động');
    }

    const token = this.generateToken(user);

    return {
      _id: user._id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
      token
    };
  }

  async adminLogin(loginDto: LoginDto) {
    const { email, username, password } = loginDto;

    if (!email && !username) {
      throw new BadRequestException('Email hoặc username là bắt buộc');
    }

    // Tìm auth bằng email hoặc username
    const query = email
      ? { email: email.toLowerCase() }
      : { username: username.toLowerCase() };

    const auth = await this.authModel.findOne(query);
    if (!auth) {
      throw new UnauthorizedException('Thông tin đăng nhập không chính xác');
    }

    const encryptedPassword = encryptPassword(password, auth.salt);
    if (encryptedPassword !== auth.password) {
      throw new UnauthorizedException('Thông tin đăng nhập không chính xác');
    }

    const user = await this.userService.findById(auth.userId.toString());
    if (!user || user.status !== 'active') {
      throw new UnauthorizedException('Tài khoản không hoạt động');
    }

    if (user.role !== 'admin') {
      throw new UnauthorizedException('Bạn không có quyền truy cập');
    }

    const token = this.generateToken(user);

    return {
      _id: user._id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
      token
    };
  }

  async register(registerDto: RegisterDto) {
    const { name, username, email, password } = registerDto;

    // Kiểm tra email đã tồn tại
    const existingAuthByEmail = await this.authModel.findOne({
      email: email.toLowerCase()
    });
    if (existingAuthByEmail) {
      throw new BadRequestException('Email đã được sử dụng');
    }

    // Kiểm tra username đã tồn tại
    const existingAuthByUsername = await this.authModel.findOne({
      username: username.toLowerCase()
    });
    if (existingAuthByUsername) {
      throw new BadRequestException('Username đã được sử dụng');
    }

    // Tạo user
    const user = await this.userService.create({
      name,
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      role: 'student',
      status: 'active'
    });

    // Tạo auth
    const salt = generateSalt();
    const hashedPassword = encryptPassword(password, salt);

    await this.authModel.create({
      userId: user._id,
      email: email.toLowerCase(),
      username: username.toLowerCase(),
      password: hashedPassword,
      salt
    });

    const token = this.generateToken(user);

    return {
      _id: user._id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
      token
    };
  }

  async loginWithGoogle(idToken: string) {
    let payload: { email?: string; sub?: string; name?: string };
    try {
      const res = await axios.get(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
        { timeout: 10000 }
      );
      payload = res.data;
    } catch {
      throw new UnauthorizedException('Token Google không hợp lệ hoặc đã hết hạn');
    }

    const email = payload.email?.toLowerCase();
    const googleId = payload.sub;
    const name = payload.name || email?.split('@')[0] || 'User';

    if (!email || !googleId) {
      throw new UnauthorizedException('Thông tin từ Google không đủ');
    }

    let auth = await this.authModel.findOne({ googleId });
    if (!auth) {
      auth = await this.authModel.findOne({ email, provider: 'google' });
    }
    if (!auth) {
      const existingByEmail = await this.authModel.findOne({ email });
      if (existingByEmail) {
        throw new BadRequestException('Email này đã được đăng ký bằng tài khoản thường. Vui lòng đăng nhập bằng mật khẩu.');
      }

      const baseUsername = email.replace(/@.*$/, '').replace(/[^a-z0-9_]/g, '_').slice(0, 25) || 'user';
      let username = baseUsername;
      let suffix = 0;
      while (await this.authModel.findOne({ username: username.toLowerCase() })) {
        suffix += 1;
        username = `${baseUsername}_${suffix}`.slice(0, 30);
      }
      username = username.toLowerCase();

      const user = await this.userService.create({
        name,
        username,
        email,
        role: 'student',
        status: 'active'
      });

      const salt = generateSalt();
      const hashedPassword = encryptPassword(generateSalt(), salt);

      await this.authModel.create({
        userId: user._id,
        email,
        username,
        password: hashedPassword,
        salt,
        provider: 'google',
        googleId
      });

      const token = this.generateToken(user);
      return {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role,
        token
      };
    }

    const user = await this.userService.findById(auth.userId.toString());
    if (!user || user.status !== 'active') {
      throw new UnauthorizedException('Tài khoản không hoạt động');
    }

    const token = this.generateToken(user);
    return {
      _id: user._id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
      token
    };
  }

  private generateToken(user: any): string {
    const payload = {
      sub: user._id,
      email: user.email,
      username: user.username,
      role: user.role
    };
    return this.jwtService.sign(payload);
  }
}
