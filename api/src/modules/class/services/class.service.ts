import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ClassRoom } from '../schemas/class.schema';
import { CreateClassDto, UpdateClassDto, QueryClassDto } from '../dtos/class.dto';

@Injectable()
export class ClassService {
  constructor(@InjectModel(ClassRoom.name) private readonly classModel: Model<ClassRoom>) {}

  async create(dto: CreateClassDto): Promise<ClassRoom> {
    const exists = await this.classModel.findOne({ code: dto.code.toUpperCase() });
    if (exists) throw new ConflictException(`Class with code "${dto.code}" already exists`);
    return this.classModel.create({ ...dto, code: dto.code.toUpperCase() });
  }

  async findAll(query: QueryClassDto) {
    const { keyword, majorId, facultyId, status, startYear, page = 1, limit = 20 } = query;
    const filter: any = {};

    if (status) filter.status = status;
    if (majorId) {
      try { filter.majorId = new Types.ObjectId(majorId); } catch { filter.majorId = majorId; }
    }
    if (facultyId) {
      try { filter.facultyId = new Types.ObjectId(facultyId); } catch { filter.facultyId = facultyId; }
    }
    if (startYear) filter.startYear = startYear;
    if (keyword) {
      filter.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { code: { $regex: keyword, $options: 'i' } }
      ];
    }

    const [data, total] = await Promise.all([
      this.classModel
        .find(filter)
        .populate('majorId', 'name code')
        .populate('facultyId', 'name code')
        .populate('advisorId', 'name email')
        .skip((page - 1) * limit)
        .limit(limit)
        .sort({ startYear: -1, code: 1 }),
      this.classModel.countDocuments(filter)
    ]);

    return { data, total, page: +page, limit: +limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string): Promise<ClassRoom> {
    const classRoom = await this.classModel
      .findById(id)
      .populate('majorId', 'name code')
      .populate('facultyId', 'name code')
      .populate('advisorId', 'name email phone');
    if (!classRoom) throw new NotFoundException('Class not found');
    return classRoom;
  }

  async findByMajor(majorId: string): Promise<ClassRoom[]> {
    let mid: any = majorId;
    try { mid = new Types.ObjectId(majorId); } catch {}
    return this.classModel.find({ majorId: mid, status: 'active' }).sort({ startYear: -1 });
  }

  async update(id: string, dto: UpdateClassDto): Promise<ClassRoom> {
    const classRoom = await this.classModel
      .findByIdAndUpdate(id, dto, { new: true })
      .populate('majorId', 'name code')
      .populate('facultyId', 'name code');
    if (!classRoom) throw new NotFoundException('Class not found');
    return classRoom;
  }

  async incrementStudentCount(classId: string, delta: number): Promise<void> {
    await this.classModel.findByIdAndUpdate(classId, { $inc: { totalStudents: delta } });
  }

  async remove(id: string): Promise<void> {
    const classRoom = await this.classModel.findByIdAndUpdate(id, { status: 'inactive' }, { new: true });
    if (!classRoom) throw new NotFoundException('Class not found');
  }
}
