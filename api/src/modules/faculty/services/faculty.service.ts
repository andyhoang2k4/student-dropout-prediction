import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Faculty } from '../schemas/faculty.schema';
import { CreateFacultyDto, UpdateFacultyDto, QueryFacultyDto } from '../dtos/faculty.dto';

@Injectable()
export class FacultyService {
  constructor(@InjectModel(Faculty.name) private readonly facultyModel: Model<Faculty>) {}

  async create(dto: CreateFacultyDto): Promise<Faculty> {
    const exists = await this.facultyModel.findOne({ code: dto.code.toUpperCase() });
    if (exists) throw new ConflictException(`Faculty with code "${dto.code}" already exists`);

    return this.facultyModel.create({ ...dto, code: dto.code.toUpperCase() });
  }

  async findAll(query: QueryFacultyDto) {
    const { keyword, status, page = 1, limit = 20 } = query;
    const filter: any = {};

    if (status) filter.status = status;
    if (keyword) {
      filter.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { code: { $regex: keyword, $options: 'i' } }
      ];
    }

    const [data, total] = await Promise.all([
      this.facultyModel
        .find(filter)
        .skip((page - 1) * limit)
        .limit(limit)
        .sort({ createdAt: -1 }),
      this.facultyModel.countDocuments(filter)
    ]);

    return { data, total, page: +page, limit: +limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string): Promise<Faculty> {
    const faculty = await this.facultyModel.findById(id);
    if (!faculty) throw new NotFoundException('Faculty not found');
    return faculty;
  }

  async findByCode(code: string): Promise<Faculty> {
    const faculty = await this.facultyModel.findOne({ code: code.toUpperCase() });
    if (!faculty) throw new NotFoundException('Faculty not found');
    return faculty;
  }

  async update(id: string, dto: UpdateFacultyDto): Promise<Faculty> {
    const faculty = await this.facultyModel.findByIdAndUpdate(id, dto, { new: true });
    if (!faculty) throw new NotFoundException('Faculty not found');
    return faculty;
  }

  async remove(id: string): Promise<void> {
    const faculty = await this.facultyModel.findByIdAndUpdate(id, { status: 'inactive' }, { new: true });
    if (!faculty) throw new NotFoundException('Faculty not found');
  }

  async getStats(id: string) {
    // Placeholder - will populate with aggregation later
    const faculty = await this.findOne(id);
    return { faculty, totalStudents: 0, totalMajors: 0 };
  }
}
