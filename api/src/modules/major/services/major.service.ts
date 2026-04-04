import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Major } from '../schemas/major.schema';
import { CreateMajorDto, UpdateMajorDto, QueryMajorDto } from '../dtos/major.dto';

@Injectable()
export class MajorService {
  constructor(@InjectModel(Major.name) private readonly majorModel: Model<Major>) {}

  async create(dto: CreateMajorDto): Promise<Major> {
    const exists = await this.majorModel.findOne({ code: dto.code.toUpperCase() });
    if (exists) throw new ConflictException(`Major with code "${dto.code}" already exists`);
    return this.majorModel.create({ ...dto, code: dto.code.toUpperCase() });
  }

  async findAll(query: QueryMajorDto) {
    const { keyword, facultyId, status, page = 1, limit = 20 } = query;
    const filter: any = {};

    if (status) filter.status = status;
    if (facultyId) {
      try { filter.facultyId = new Types.ObjectId(facultyId); }
      catch { filter.facultyId = facultyId; }
    }
    if (keyword) {
      filter.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { code: { $regex: keyword, $options: 'i' } }
      ];
    }

    const [data, total] = await Promise.all([
      this.majorModel
        .find(filter)
        .populate('facultyId', 'name code')
        .skip((page - 1) * limit)
        .limit(limit)
        .sort({ createdAt: -1 }),
      this.majorModel.countDocuments(filter)
    ]);

    return { data, total, page: +page, limit: +limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string): Promise<Major> {
    const major = await this.majorModel.findById(id).populate('facultyId', 'name code');
    if (!major) throw new NotFoundException('Major not found');
    return major;
  }

  async findByFaculty(facultyId: string): Promise<Major[]> {
    let fid: any = facultyId;
    try { fid = new Types.ObjectId(facultyId); } catch {}
    return this.majorModel.find({ facultyId: fid, status: 'active' }).sort({ name: 1 });
  }

  async update(id: string, dto: UpdateMajorDto): Promise<Major> {
    const major = await this.majorModel.findByIdAndUpdate(id, dto, { new: true }).populate('facultyId', 'name code');
    if (!major) throw new NotFoundException('Major not found');
    return major;
  }

  async remove(id: string): Promise<void> {
    const major = await this.majorModel.findByIdAndUpdate(id, { status: 'inactive' }, { new: true });
    if (!major) throw new NotFoundException('Major not found');
  }
}
