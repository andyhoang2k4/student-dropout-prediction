import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as crypto from 'crypto';
import { Student } from '../schemas/student.schema';
import { CreateStudentDto, UpdateStudentDto, QueryStudentDto } from '../dtos/student.dto';
import { User } from '../../user/schemas/user.schema';
import { Auth } from '../../auth/schemas/auth.schema';
import { ClassRoom } from '../../class/schemas/class.schema';
import { Major } from '../../major/schemas/major.schema';
import { Faculty } from '../../faculty/schemas/faculty.schema';
import { encryptPassword, generateSalt } from 'src/kernel/helpers/string.helper';

// ── Vietnamese name pools ──────────────────────────────────────────────────────
const HO = ['Nguyễn','Trần','Lê','Phạm','Hoàng','Huỳnh','Vũ','Đặng','Bùi','Đỗ','Hồ','Ngô','Dương','Lý','Đinh'];
const TEN_NAM = ['Minh','Nam','Hùng','Đức','Tuấn','Anh','Quân','Khoa','Bình','Long','Phúc','Hải','Dũng','Thành','Tài'];
const TEN_NU  = ['Lan','Hoa','Linh','Thu','Mai','Ngọc','Thủy','Hương','Vy','Trang','Yến','Hằng','Hiền','Loan','Phương'];
const DEM_NAM = ['Văn','Đình','Trọng','Quốc','Hữu','Công','Quang','Thành'];
const DEM_NU  = ['Thị','Ngọc','Minh','Thanh','Khánh','Bích','Thu','Phương'];

const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const rnd = (min: number, max: number) => Math.random() * (max - min) + min;
const rndInt = (min: number, max: number) => Math.floor(rnd(min, max + 1));
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round2 = (v: number) => Math.round(v * 100) / 100;

function makeName(gender: 'male' | 'female'): string {
  const ho = pick(HO);
  return gender === 'male'
    ? `${ho} ${pick(DEM_NAM)} ${pick(TEN_NAM)}`
    : `${ho} ${pick(DEM_NU)} ${pick(TEN_NU)}`;
}

function makePhone(): string {
  const pfx = pick(['032','033','034','036','038','086','096','097','098','070','079']);
  return pfx + Array.from({ length: 7 }, () => rndInt(0, 9)).join('');
}

function randomStudentData(isHighRisk: boolean) {
  const gpa      = round2(clamp(isHighRisk ? rnd(0.8, 1.9) : rnd(2.2, 3.8), 0, 4));
  const gpa1     = round2(clamp(isHighRisk ? rnd(2.0, 5.5) : rnd(6.0, 9.5), 0, 10));
  const gpa2     = round2(clamp(gpa1 + rnd(isHighRisk ? -1.5 : -0.8, isHighRisk ? 0.5 : 1.0), 0, 10));
  return {
    gpa, gpaSemester1: gpa1, gpaSemester2: gpa2,
    warningCount:       isHighRisk ? rndInt(1, 3) : rndInt(0, 1),
    failedSubjects:     isHighRisk ? rndInt(2, 8) : rndInt(0, 2),
    retakeSubjects:     isHighRisk ? rndInt(1, 4) : 0,
    absentSessions:     isHighRisk ? rndInt(10, 40) : rndInt(0, 10),
    hasScholarship:     Math.random() < (isHighRisk ? 0.05 : 0.30),
    tuitionDebt:        Math.random() < (isHighRisk ? 0.65 : 0.12),
    tuitionDebtAmount:  isHighRisk && Math.random() < 0.5 ? Math.round(rnd(5e6, 25e6) / 5e5) * 5e5 : 0,
    isPolicyStudent:    Math.random() < 0.15,
    isInPovertyHousehold: Math.random() < (isHighRisk ? 0.35 : 0.08),
    residenceType:      (isHighRisk ? pick(['rural','remote','urban']) : pick(['urban','rural'])) as any,
    status:             (isHighRisk && Math.random() < 0.15 ? 'dropped_out' : 'studying') as any,
    totalCreditsEarned: isHighRisk ? rndInt(20, 80) : rndInt(60, 120),
    totalCreditsRequired: pick([120, 130, 140]),
    currentSemester:    rndInt(1, 8),
  };
}

@Injectable()
export class StudentService {
  constructor(
    @InjectModel(Student.name)  private readonly studentModel:  Model<Student>,
    @InjectModel(User.name)      private readonly userModel:     Model<User>,
    @InjectModel(Auth.name)      private readonly authModel:     Model<Auth>,
    @InjectModel(ClassRoom.name) private readonly classModel:    Model<ClassRoom>,
    @InjectModel(Major.name)     private readonly majorModel:    Model<Major>,
    @InjectModel(Faculty.name)   private readonly facultyModel:  Model<Faculty>,
  ) {}

  // ── Helper: tạo user account cho sinh viên ─────────────────────────────────
  private async createStudentAccount(studentCode: string, email?: string): Promise<Types.ObjectId> {
    const username = studentCode.toLowerCase();
    const userEmail = (email || `${username}@sv.vn`).toLowerCase();
    const password = 'student123';

    // Kiểm tra tồn tại
    let user = await this.userModel.findOne({ $or: [{ username }, { email: userEmail }] });
    if (!user) {
      user = await this.userModel.create({
        name: studentCode,
        email: userEmail,
        username,
        role: 'student',
        status: 'active',
      });
      const salt = generateSalt();
      await this.authModel.create({
        userId: user._id,
        email: userEmail,
        username,
        password: encryptPassword(password, salt),
        salt,
        provider: 'local',
      });
    }
    return user._id as Types.ObjectId;
  }

  // ── Create (manual) — tự tạo account kèm theo ────────────────────────────────
  async create(dto: CreateStudentDto): Promise<Student> {
    const code = dto.studentCode.toUpperCase();
    const exists = await this.studentModel.findOne({ studentCode: code });
    if (exists) throw new ConflictException(`Student with code "${code}" already exists`);

    const userId = await this.createStudentAccount(code, dto.email);

    const student = await this.studentModel.create({
      ...dto,
      studentCode: code,
      userId,
      email: dto.email || `${code.toLowerCase()}@sv.vn`,
    });

    // Link user → student
    await this.userModel.findByIdAndUpdate(userId, {
      studentId: student._id,
      name: dto.fullName,
    });

    return student;
  }

  // ── Bulk generate (auto) ───────────────────────────────────────────────────
  async bulkGenerate(opts: {
    count: number;
    classId: string;
    majorId: string;
    facultyId: string;
    enrollmentYear: number;
    highRiskRatio?: number;
  }): Promise<{ created: number; students: Student[] }> {
    const { count, classId, majorId, facultyId, enrollmentYear, highRiskRatio = 0.3 } = opts;

    if (count < 1 || count > 500) throw new BadRequestException('Số lượng sinh viên phải từ 1 đến 500');

    // Lấy prefix từ facultyId để tạo mã sinh viên
    const faculty = await this.userModel.db.collection('faculties').findOne({ _id: new Types.ObjectId(facultyId) });
    const shortCode = (faculty?.code || 'SV').slice(0, 2).toUpperCase();
    const yearShort = enrollmentYear % 100;

    // Tìm số thứ tự bắt đầu
    const existing = await this.studentModel.countDocuments({
      studentCode: { $regex: `^B${yearShort}D${shortCode}` }
    });
    let seq = existing + 1;

    const created: Student[] = [];
    const password = 'student123';

    for (let i = 0; i < count; i++) {
      // Tạo mã SV
      let studentCode: string;
      let attempts = 0;
      do {
        studentCode = `B${yearShort}D${shortCode}${String(seq++).padStart(3, '0')}`;
        attempts++;
        if (attempts > 100) throw new BadRequestException('Không thể tạo mã sinh viên duy nhất');
      } while (await this.studentModel.findOne({ studentCode }));

      const gender: 'male' | 'female' = Math.random() < 0.48 ? 'female' : 'male';
      const fullName = makeName(gender);
      const isHighRisk = Math.random() < highRiskRatio;
      const academicData = randomStudentData(isHighRisk);
      const email = `${studentCode.toLowerCase()}@sv.vn`;

      // Tạo user account
      const username = studentCode.toLowerCase();
      let user = await this.userModel.findOne({ $or: [{ username }, { email }] });
      if (!user) {
        user = await this.userModel.create({
          name: fullName, email, username,
          role: 'student', status: 'active',
        });
        const salt = generateSalt();
        await this.authModel.create({
          userId: user._id, email, username,
          password: encryptPassword(password, salt), salt, provider: 'local',
        });
      }

      const student = await this.studentModel.create({
        studentCode,
        fullName,
        gender,
        email,
        phone: makePhone(),
        dateOfBirth: new Date(Date.now() - rnd(18, 25) * 365 * 86400000),
        classId: new Types.ObjectId(classId),
        majorId: new Types.ObjectId(majorId),
        facultyId: new Types.ObjectId(facultyId),
        enrollmentYear,
        graduationYear: enrollmentYear + 4,
        userId: user._id,
        ...academicData,
      });

      // Link user → student
      await this.userModel.findByIdAndUpdate(user._id, {
        studentId: student._id,
        name: fullName,
      });

      created.push(student);
    }

    return { created: created.length, students: created };
  }

  async findAll(query: QueryStudentDto) {
    const {
      keyword, classId, majorId, facultyId, status, gender,
      enrollmentYear, hasScholarship, tuitionDebt,
      minGpa, maxGpa, minWarningCount,
      sortBy = 'createdAt', sortOrder = 'desc',
      page = 1, limit = 20
    } = query;

    const filter: any = {};

    if (status) filter.status = status;
    if (classId) filter.classId = classId;
    if (majorId) filter.majorId = majorId;
    if (facultyId) filter.facultyId = facultyId;
    if (gender) filter.gender = gender;
    if (enrollmentYear) filter.enrollmentYear = enrollmentYear;
    if (hasScholarship !== undefined) filter.hasScholarship = hasScholarship;
    if (tuitionDebt !== undefined) filter.tuitionDebt = tuitionDebt;

    if (minGpa !== undefined || maxGpa !== undefined) {
      filter.gpa = {};
      if (minGpa !== undefined) filter.gpa.$gte = minGpa;
      if (maxGpa !== undefined) filter.gpa.$lte = maxGpa;
    }

    if (minWarningCount !== undefined) {
      filter.warningCount = { $gte: minWarningCount };
    }

    if (keyword) {
      filter.$or = [
        { fullName: { $regex: keyword, $options: 'i' } },
        { studentCode: { $regex: keyword, $options: 'i' } },
        { email: { $regex: keyword, $options: 'i' } },
        { phone: { $regex: keyword, $options: 'i' } }
      ];
    }

    const sortOptions: any = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [data, total] = await Promise.all([
      this.studentModel
        .find(filter)
        .populate('classId', 'name code')
        .populate('majorId', 'name code')
        .populate('facultyId', 'name code')
        .select('-embedding')
        .sort(sortOptions)
        .skip((page - 1) * limit)
        .limit(limit),
      this.studentModel.countDocuments(filter)
    ]);

    return { data, total, page: +page, limit: +limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string): Promise<Student> {
    const student = await this.studentModel
      .findById(id)
      .populate('classId', 'name code academicYear')
      .populate('majorId', 'name code durationYears')
      .populate('facultyId', 'name code')
      .populate('userId', 'name email')
      .select('-embedding');

    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  async findByStudentCode(studentCode: string): Promise<Student> {
    const student = await this.studentModel
      .findOne({ studentCode: studentCode.toUpperCase() })
      .populate('classId', 'name code')
      .populate('majorId', 'name code')
      .populate('facultyId', 'name code')
      .select('-embedding');

    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  async findByUserId(userId: string): Promise<Student | null> {
    return this.studentModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .populate('classId', 'name code')
      .populate('majorId', 'name code')
      .populate('facultyId', 'name code')
      .select('-embedding');
  }

  async update(id: string, dto: UpdateStudentDto): Promise<Student> {
    const student = await this.studentModel
      .findByIdAndUpdate(id, dto, { new: true, runValidators: true })
      .populate('classId', 'name code')
      .populate('majorId', 'name code')
      .populate('facultyId', 'name code')
      .select('-embedding');

    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  async updateEmbedding(id: string, embedding: number[]): Promise<void> {
    await this.studentModel.findByIdAndUpdate(id, {
      embedding,
      embeddingUpdatedAt: new Date()
    });
  }

  async findWithEmbedding(id: string): Promise<Student | null> {
    return this.studentModel.findById(id);
  }

  async remove(id: string): Promise<void> {
    const student = await this.studentModel.findByIdAndUpdate(
      id,
      { status: 'suspended' },
      { new: true }
    );
    if (!student) throw new NotFoundException('Student not found');
  }

  async getDropoutStats() {
    const stats = await this.studentModel.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          avgGpa: { $avg: '$gpa' }
        }
      }
    ]);

    const total = await this.studentModel.countDocuments();
    return { total, byStatus: stats };
  }

  async getRiskDistribution() {
    return this.studentModel.aggregate([
      {
        $facet: {
          byWarningCount: [
            { $group: { _id: '$warningCount', count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
          ],
          byGpaRange: [
            {
              $bucket: {
                groupBy: '$gpa',
                boundaries: [0, 1, 2, 2.5, 3, 3.5, 4],
                default: 'Other',
                output: { count: { $sum: 1 } }
              }
            }
          ],
          tuitionDebt: [
            { $match: { tuitionDebt: true } },
            { $count: 'count' }
          ],
          withScholarship: [
            { $match: { hasScholarship: true } },
            { $count: 'count' }
          ]
        }
      }
    ]);
  }

  async findHighRiskStudents(limit = 50) {
    return this.studentModel
      .find({
        status: 'studying',
        $or: [
          { warningCount: { $gte: 2 } },
          { gpa: { $lt: 1.5 } },
          { tuitionDebt: true, failedSubjects: { $gte: 3 } }
        ]
      })
      .populate('classId', 'name code')
      .populate('facultyId', 'name code')
      .select('-embedding')
      .sort({ warningCount: -1, gpa: 1 })
      .limit(limit);
  }

  // ─── Import from CSV rows ────────────────────────────────────────────────────
  async importFromCSV(rows: any[]): Promise<{ success: number; failed: number; errors: string[] }> {
    let success = 0; let failed = 0;
    const errors: string[] = [];

    const STATUS_MAP: Record<string, string> = {
      'Đang học': 'studying', 'Tốt nghiệp': 'graduated', 'Bỏ học': 'dropped_out',
      'Đình chỉ': 'suspended', 'Chuyển trường': 'transferred', 'Bảo lưu': 'deferred',
      'studying': 'studying', 'graduated': 'graduated', 'dropped_out': 'dropped_out',
      'suspended': 'suspended', 'transferred': 'transferred', 'deferred': 'deferred',
    };
    const GENDER_MAP: Record<string, string> = { 'Nam': 'male', 'Nữ': 'female', 'Khác': 'other', male: 'male', female: 'female', other: 'other' };
    const RESIDENCE_MAP: Record<string, string> = { 'Thành thị': 'urban', 'Nông thôn': 'rural', 'Vùng sâu': 'remote', urban: 'urban', rural: 'rural', remote: 'remote' };
    const bool = (v: string) => v === 'Có' || v === 'true' || v === '1';
    const num = (v: string, def = 0) => { const n = parseFloat(v); return isNaN(n) ? def : n; };

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      try {
        if (!r.studentCode || !r.fullName) { failed++; errors.push(`Dòng ${i + 2}: Thiếu mã SV hoặc họ tên`); continue; }

        // Resolve references by name
        const faculty = r.facultyName ? await this.facultyModel.findOne({ name: { $regex: new RegExp(r.facultyName.trim(), 'i') } }) : null;
        const major   = r.majorName   ? await this.majorModel.findOne({ name: { $regex: new RegExp(r.majorName.trim(), 'i') } }) : null;
        const cls     = r.className    ? await this.classModel.findOne({ name: { $regex: new RegExp(r.className.trim(), 'i') } }) : null;

        const studentData: Partial<Student> = {
          studentCode: r.studentCode.trim().toUpperCase(),
          fullName: r.fullName.trim(),
          gender: (GENDER_MAP[r.gender] as any) ?? 'male',
          dateOfBirth: r.dateOfBirth ? new Date(r.dateOfBirth) : undefined,
          phone: r.phone || undefined,
          email: r.email || undefined,
          classId: cls?._id,
          majorId: major?._id,
          facultyId: faculty?._id,
          enrollmentYear: parseInt(r.enrollmentYear) || new Date().getFullYear(),
          gpa: num(r.gpa),
          gpaSemester1: num(r.gpaSemester1),
          gpaSemester2: num(r.gpaSemester2),
          totalCreditsEarned: num(r.totalCreditsEarned),
          totalCreditsRequired: num(r.totalCreditsRequired, 120),
          failedSubjects: num(r.failedSubjects),
          retakeSubjects: num(r.retakeSubjects),
          absentSessions: num(r.absentSessions),
          warningCount: num(r.warningCount),
          hasScholarship: bool(r.hasScholarship),
          tuitionDebt: bool(r.tuitionDebt),
          tuitionDebtAmount: num(r.tuitionDebtAmount),
          isPolicyStudent: bool(r.isPolicyStudent),
          isInPovertyHousehold: bool(r.isInPovertyHousehold),
          residenceType: (RESIDENCE_MAP[r.residenceType] as any) ?? 'urban',
          status: (STATUS_MAP[r.status] as any) ?? 'studying',
        };

        await this.studentModel.findOneAndUpdate(
          { studentCode: studentData.studentCode },
          { $set: studentData },
          { upsert: true, new: true }
        );
        success++;
      } catch (e: any) {
        failed++;
        errors.push(`Dòng ${i + 2} (${rows[i]?.studentCode ?? '?'}): ${e.message}`);
      }
    }
    return { success, failed, errors };
  }
}
