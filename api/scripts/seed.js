#!/usr/bin/env node
/**
 * ============================================================
 *  SEED SCRIPT — Student Dropout Prediction System
 * ============================================================
 *  Tạo dữ liệu fake cho toàn bộ hệ thống:
 *    ✓ Faculties (Khoa)
 *    ✓ Majors (Ngành)
 *    ✓ Classes (Lớp)
 *    ✓ Users — Teachers + Student accounts
 *    ✓ Auths (hashed password)
 *    ✓ Students (hồ sơ sinh viên đầy đủ)
 *    ✓ AcademicRecords (kết quả học kỳ)
 *    ✓ PredictionResults (kết quả dự báo)
 *
 *  Usage:
 *    node api/scripts/seed.js                    # 150 SV mặc định
 *    node api/scripts/seed.js --students 300     # Tuỳ chỉnh số SV
 *    node api/scripts/seed.js --clean            # Xoá data cũ trước
 *    node api/scripts/seed.js --clean --students 500
 *
 *  Tài khoản tạo ra:
 *    Admin:    admin@yopmail.com / adminadmin  (từ migration)
 *    Students: b21dccn001@sv.vn / student123
 * ============================================================
 */

// Load .env khi chạy trực tiếp; khi chạy qua script.js thì đã được load sẵn
if (require.main === module) {
  require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
}

const mongoose = require('mongoose');
const crypto   = require('crypto');

// ─── Parse CLI args ──────────────────────────────────────────────────────────
const args         = process.argv.slice(2);
const CLEAN        = args.includes('--clean');
const studentCount = (() => {
  const idx = args.indexOf('--students');
  return idx !== -1 ? parseInt(args[idx + 1], 10) : 150;
})();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/student-dropout-prediction';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const encryptPassword = (pw, salt) =>
  crypto.pbkdf2Sync(pw, salt, 10000, 64, 'sha1').toString('base64');

const generateSalt = () => crypto.randomBytes(16).toString('base64');

const rnd    = (min, max) => Math.random() * (max - min) + min;
const rndInt = (min, max) => Math.floor(rnd(min, max + 1));
const pick   = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp  = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round2 = (v) => Math.round(v * 100) / 100;

// ─── Vietnamese data pools ───────────────────────────────────────────────────
const HO = ['Nguyễn','Trần','Lê','Phạm','Hoàng','Huỳnh','Vũ','Đặng','Bùi','Đỗ','Hồ','Ngô','Dương','Lý','Đinh'];
const TEN_NAM = ['Minh','Nam','Hùng','Đức','Tuấn','Anh','Quân','Khoa','Bình','Long','Phúc','Hải','Dũng','Thành','Tài'];
const TEN_NU  = ['Lan','Hoa','Linh','Thu','Mai','Ngọc','Thủy','Hương','Vy','Trang','Yến','Hằng','Hiền','Loan','Phương'];
const TEN_DEM_NAM = ['Văn','Đình','Trọng','Quốc','Hữu','Công','Quang','Thành'];
const TEN_DEM_NU  = ['Thị','Ngọc','Minh','Thanh','Khánh','Bích','Thu','Phương'];

const SUBJECTS = [
  { code: 'MATH101', name: 'Toán cao cấp A1', credits: 4 },
  { code: 'MATH102', name: 'Toán cao cấp A2', credits: 4 },
  { code: 'PHYS101', name: 'Vật lý đại cương', credits: 3 },
  { code: 'ENG101',  name: 'Tiếng Anh 1', credits: 3 },
  { code: 'ENG102',  name: 'Tiếng Anh 2', credits: 3 },
  { code: 'IT101',   name: 'Nhập môn lập trình', credits: 3 },
  { code: 'IT102',   name: 'Cấu trúc dữ liệu & Giải thuật', credits: 3 },
  { code: 'IT201',   name: 'Lập trình hướng đối tượng', credits: 3 },
  { code: 'IT202',   name: 'Cơ sở dữ liệu', credits: 3 },
  { code: 'IT301',   name: 'Mạng máy tính', credits: 3 },
  { code: 'IT302',   name: 'Hệ điều hành', credits: 3 },
  { code: 'IT401',   name: 'Lập trình web', credits: 3 },
  { code: 'IT402',   name: 'Trí tuệ nhân tạo', credits: 3 },
  { code: 'EC101',   name: 'Kinh tế vi mô', credits: 3 },
  { code: 'AC101',   name: 'Kế toán đại cương', credits: 3 },
  { code: 'MK101',   name: 'Marketing căn bản', credits: 3 },
  { code: 'CN101',   name: 'Điện tử cơ bản', credits: 3 },
  { code: 'CN201',   name: 'Kỹ thuật số', credits: 3 },
];

const DROPOUT_REASONS = [
  'Khó khăn tài chính, không đủ tiền đóng học phí',
  'Kết quả học tập yếu, bị buộc thôi học',
  'Điều kiện gia đình đặc biệt khó khăn',
  'Đi làm thêm để trang trải học phí, thiếu thời gian học',
  'Sức khoẻ không đảm bảo',
  'Mất định hướng nghề nghiệp',
];

const AI_ANALYSES = [
  'Sinh viên có xu hướng học lực yếu từ kỳ 1, cần can thiệp sớm từ giảng viên cố vấn.',
  'Mặc dù có khó khăn tài chính nhưng tinh thần học tập tốt. Cần hỗ trợ học bổng/vay vốn.',
  'Tỷ lệ vắng mặt cao kết hợp với nợ học phí là hai yếu tố nguy cơ chính.',
  'GPA đang giảm dần qua các kỳ học — cần tư vấn học thuật và điều chỉnh lịch học.',
  'Sinh viên có năng lực nhưng thiếu động lực học tập, nên tư vấn định hướng nghề nghiệp.',
];

const RECOMMENDATIONS = {
  low: ['Tiếp tục duy trì kết quả học tập tốt', 'Tham gia câu lạc bộ học thuật để phát triển thêm'],
  medium: ['Tham gia các buổi tư vấn học vụ định kỳ', 'Cải thiện tỷ lệ tham dự lớp học', 'Lập kế hoạch học tập cụ thể cho kỳ tiếp theo'],
  high: ['Gặp giảng viên cố vấn học tập ngay trong tuần này', 'Đăng ký xét học bổng hoặc hỗ trợ tài chính', 'Tham gia chương trình kèm cặp học thuật'],
  critical: ['Liên hệ phòng công tác sinh viên ngay hôm nay', 'Xem xét bảo lưu kết quả học tập tạm thời', 'Yêu cầu hỗ trợ tài chính khẩn cấp từ nhà trường'],
};

const RISK_FACTORS = {
  low: ['GPA ổn định', 'Tỷ lệ chuyên cần tốt'],
  medium: ['GPA có dấu hiệu giảm nhẹ', 'Có môn phải học lại'],
  high: ['GPA dưới 2.0', 'Cảnh báo học vụ', 'Nợ học phí'],
  critical: ['GPA dưới 1.5', 'Cảnh báo học vụ mức 3', 'Nợ học phí lớn', 'Vắng quá nhiều buổi học'],
};

// ─── Static master data (Faculties + Majors gộp chung) ───────────────────────
const FACULTIES_DATA = [
  {
    code: 'CNTT', name: 'Công nghệ Thông tin', description: 'Khoa Công nghệ Thông tin',
    majors: [
      { code: 'CNTT01', name: 'Công nghệ thông tin',   durationYears: 4 },
      { code: 'CNTT02', name: 'An toàn thông tin',      durationYears: 4 },
      { code: 'CNTT03', name: 'Trí tuệ nhân tạo',       durationYears: 4 },
      { code: 'CNTT04', name: 'Kỹ thuật phần mềm',      durationYears: 4 },
      { code: 'CNTT05', name: 'Khoa học dữ liệu',       durationYears: 4 },
    ],
  },
  {
    code: 'KTQT', name: 'Kinh tế Quốc tế', description: 'Khoa Kinh tế Quốc tế',
    majors: [
      { code: 'KTQT01', name: 'Kinh tế quốc tế',        durationYears: 4 },
      { code: 'KTQT02', name: 'Thương mại điện tử',      durationYears: 4 },
      { code: 'KTQT03', name: 'Tài chính — Ngân hàng',  durationYears: 4 },
      { code: 'KTQT04', name: 'Kế toán kiểm toán',      durationYears: 4 },
    ],
  },
  {
    code: 'DTVT', name: 'Điện tử Viễn thông', description: 'Khoa Điện tử Viễn thông',
    majors: [
      { code: 'DTVT01', name: 'Điện tử Viễn thông',     durationYears: 4 },
      { code: 'DTVT02', name: 'Kỹ thuật điện',           durationYears: 4 },
      { code: 'DTVT03', name: 'Tự động hóa',             durationYears: 4 },
    ],
  },
  {
    code: 'QTKD', name: 'Quản trị Kinh doanh', description: 'Khoa Quản trị Kinh doanh',
    majors: [
      { code: 'QTKD01', name: 'Quản trị kinh doanh',               durationYears: 4 },
      { code: 'QTKD02', name: 'Marketing',                           durationYears: 4 },
      { code: 'QTKD03', name: 'Quản trị nhân lực',                  durationYears: 4 },
      { code: 'QTKD04', name: 'Logistics & Quản lý chuỗi cung ứng', durationYears: 4 },
    ],
  },
  {
    code: 'NGON', name: 'Ngôn ngữ Anh', description: 'Khoa Ngôn ngữ Anh',
    majors: [
      { code: 'NGON01', name: 'Ngôn ngữ Anh',            durationYears: 4 },
      { code: 'NGON02', name: 'Biên — Phiên dịch Anh',   durationYears: 4 },
      { code: 'NGON03', name: 'Ngôn ngữ Anh — Kinh tế',  durationYears: 4 },
    ],
  },
];

// Flat list dùng cho các bước khác (classes, students)
const MAJORS_DATA = FACULTIES_DATA.flatMap(f =>
  f.majors.map(m => ({ ...m, facultyCode: f.code }))
);

// ─── Generator functions ──────────────────────────────────────────────────────
function makeName(gender) {
  const ho = pick(HO);
  if (gender === 'male') return `${ho} ${pick(TEN_DEM_NAM)} ${pick(TEN_NAM)}`;
  return `${ho} ${pick(TEN_DEM_NU)} ${pick(TEN_NU)}`;
}

function makePhone() {
  const prefixes = ['032','033','034','035','036','038','086','096','097','098','070','079'];
  return pick(prefixes) + Array.from({ length: 7 }, () => rndInt(0, 9)).join('');
}

function gradePoint(score) {
  if (score >= 8.5) return 4.0;
  if (score >= 8.0) return 3.5;
  if (score >= 7.0) return 3.0;
  if (score >= 6.5) return 2.5;
  if (score >= 5.5) return 2.0;
  if (score >= 5.0) return 1.5;
  if (score >= 4.0) return 1.0;
  return 0.0;
}

function letterGrade(score) {
  if (score >= 9.0) return 'A+';
  if (score >= 8.5) return 'A';
  if (score >= 8.0) return 'B+';
  if (score >= 7.0) return 'B';
  if (score >= 6.5) return 'C+';
  if (score >= 5.5) return 'C';
  if (score >= 5.0) return 'D+';
  if (score >= 4.0) return 'D';
  return 'F';
}

function makeSubjectResults(semesterGpa10, count, isHighRisk) {
  const pool = [...SUBJECTS].sort(() => Math.random() - 0.5).slice(0, count);
  return pool.map((subj) => {
    const base  = clamp(semesterGpa10 + rnd(isHighRisk ? -2 : -1.5, isHighRisk ? 1 : 2), 0, 10);
    const mid   = round2(clamp(base + rnd(-1, 1), 0, 10));
    const final = round2(clamp(base + rnd(-1, 1), 0, 10));
    const total = round2(mid * 0.4 + final * 0.6);
    return {
      subjectCode: subj.code,
      subjectName: subj.name,
      credits: subj.credits,
      midtermScore: mid,
      finalScore: final,
      totalScore: total,
      gradePoint: gradePoint(total),
      letterGrade: letterGrade(total),
      isPassed: total >= 4.0,
      isRetake: total < 4.0 && Math.random() < 0.4,
      absentSessions: isHighRisk ? rndInt(0, 8) : rndInt(0, 3),
    };
  });
}

function makeStudentProfile(opts) {
  const { studentCode, gender, classId, majorId, facultyId, enrollmentYear, isHighRisk, userId } = opts;
  const currentYear     = 2025;
  const maxSem          = Math.min(8, Math.max(1, (currentYear - enrollmentYear) * 2));
  const currentSemester = rndInt(1, maxSem);

  let gpa, gpa1, gpa2, warningCount, failedSubjects, retakeSubjects;
  let absentSessions, hasScholarship, tuitionDebt, tuitionDebtAmount;
  let isPolicyStudent, isInPovertyHousehold, residenceType, status;

  if (isHighRisk) {
    gpa      = round2(clamp(rnd(0.8, 1.9), 0, 4));
    gpa1     = round2(clamp(rnd(2.0, 5.5), 0, 10));
    gpa2     = round2(clamp(gpa1 + rnd(-1.5, 0.5), 0, 10));
    warningCount  = rndInt(1, 3);
    failedSubjects= rndInt(2, 8);
    retakeSubjects= rndInt(1, failedSubjects);
    absentSessions= rndInt(10, 40);
    hasScholarship= Math.random() < 0.05;
    tuitionDebt   = Math.random() < 0.65;
    tuitionDebtAmount = tuitionDebt ? Math.round(rnd(5e6, 35e6) / 5e5) * 5e5 : 0;
    isPolicyStudent   = Math.random() < 0.25;
    isInPovertyHousehold = Math.random() < 0.35;
    residenceType = Math.random() < 0.5 ? 'rural' : (Math.random() < 0.5 ? 'remote' : 'urban');
    status = warningCount >= 3 && Math.random() < 0.6 ? 'dropped_out'
           : warningCount >= 2 && Math.random() < 0.2 ? 'suspended'
           : 'studying';
  } else {
    gpa      = round2(clamp(rnd(2.2, 3.8), 0, 4));
    gpa1     = round2(clamp(rnd(6.0, 9.5), 0, 10));
    gpa2     = round2(clamp(gpa1 + rnd(-0.8, 1.0), 0, 10));
    warningCount  = rndInt(0, 1);
    failedSubjects= rndInt(0, 2);
    retakeSubjects= rndInt(0, failedSubjects);
    absentSessions= rndInt(0, 10);
    hasScholarship= Math.random() < 0.30;
    tuitionDebt   = Math.random() < 0.12;
    tuitionDebtAmount = tuitionDebt ? Math.round(rnd(0, 5e6) / 5e5) * 5e5 : 0;
    isPolicyStudent   = Math.random() < 0.15;
    isInPovertyHousehold = Math.random() < 0.08;
    residenceType = Math.random() < 0.55 ? 'urban' : (Math.random() < 0.6 ? 'rural' : 'remote');
    status = Math.random() < 0.03 ? 'deferred' : 'studying';
  }

  const creditsRequired = pick([120, 130, 140]);
  const ratio = isHighRisk ? rnd(0.3, 0.7) : rnd(0.7, 1.0);
  const expected = creditsRequired * (currentSemester / 8);
  const creditsEarned = Math.min(creditsRequired, Math.max(0, Math.round(expected * ratio)));

  return {
    studentCode,
    fullName: makeName(gender),
    gender,
    dateOfBirth: new Date(Date.now() - rnd(18, 25) * 365 * 86400000),
    phone: makePhone(),
    email: `${studentCode.toLowerCase()}@sv.vn`,
    classId, majorId, facultyId,
    enrollmentYear,
    graduationYear: enrollmentYear + 4,
    currentSemester,
    gpa, gpaSemester1: gpa1, gpaSemester2: gpa2,
    totalCreditsEarned: creditsEarned,
    totalCreditsRequired: creditsRequired,
    failedSubjects, retakeSubjects, absentSessions, warningCount,
    hasScholarship, tuitionDebt, tuitionDebtAmount,
    hasFinancialAid: isPolicyStudent || isInPovertyHousehold,
    isOrphan: Math.random() < 0.02,
    isPolicyStudent, isInPovertyHousehold, residenceType, status,
    dropoutDate:   status === 'dropped_out' ? new Date(Date.now() - rnd(30, 180) * 86400000) : undefined,
    dropoutReason: status === 'dropped_out' ? pick(DROPOUT_REASONS) : undefined,
    userId,
    createdAt: new Date(), updatedAt: new Date(),
  };
}

function makeAcademicRecords(studentId, enrollmentYear, currentSemester, isHighRisk) {
  const records = [];
  for (let sem = 1; sem <= currentSemester; sem++) {
    const yearOffset  = Math.floor((sem - 1) / 2);
    const yr1         = enrollmentYear + yearOffset;
    const academicYear = `${yr1}-${yr1 + 1}`;
    const semGpa10    = isHighRisk
      ? clamp(rnd(2.5, 6.0) - (sem > 2 ? rnd(0, 1.5) : 0), 0, 10)
      : clamp(rnd(6.0, 9.5), 0, 10);
    const subjects    = makeSubjectResults(semGpa10, rndInt(4, 6), isHighRisk);
    const failed      = subjects.filter((s) => !s.isPassed).reduce((t, s) => t + s.credits, 0);
    const registered  = rndInt(14, 22);
    const hasWarning  = semGpa10 < 5.0 || (isHighRisk && Math.random() < 0.4);

    records.push({
      studentId,
      semester: sem,
      academicYear,
      semesterGpa: round2(semGpa10),
      semesterGpaScale4: round2(gradePoint(semGpa10)),
      registeredCredits: registered,
      earnedCredits: Math.max(0, registered - failed),
      failedCredits: failed,
      subjects,
      hasAcademicWarning: hasWarning,
      warningLevel: hasWarning ? rndInt(1, 3) : undefined,
      createdAt: new Date(), updatedAt: new Date(),
    });
  }
  return records;
}

function makePrediction(studentId, student, predictedById) {
  const { gpa, warningCount, tuitionDebt, tuitionDebtAmount, failedSubjects, absentSessions, hasScholarship, isInPovertyHousehold } = student;

  let prob = 0.10;
  if (gpa < 1.0)             prob += 0.45;
  else if (gpa < 1.5)        prob += 0.30;
  else if (gpa < 2.0)        prob += 0.20;
  if (warningCount >= 3)     prob += 0.35;
  else if (warningCount === 2) prob += 0.20;
  else if (warningCount === 1) prob += 0.08;
  if (tuitionDebt && tuitionDebtAmount > 20e6) prob += 0.18;
  else if (tuitionDebt)      prob += 0.08;
  if (failedSubjects >= 5)   prob += 0.12;
  else if (failedSubjects >= 3) prob += 0.07;
  if (absentSessions > 20)   prob += 0.10;
  if (hasScholarship)        prob -= 0.10;
  if (isInPovertyHousehold)  prob += 0.05;
  prob = clamp(prob + (Math.random() - 0.5) * 0.06, 0.01, 0.97);

  const riskScore = Math.round(prob * 100);
  const riskLevel = riskScore >= 70 ? 'critical' : riskScore >= 50 ? 'high' : riskScore >= 30 ? 'medium' : 'low';

  return {
    studentId,
    predictedBy: predictedById,
    dropoutProbability: round2(prob),
    riskScore,
    riskLevel,
    prediction: prob >= 0.5,
    featureImportances: [
      { feature: 'gpa',             value: gpa,               importance: round2(rnd(0.15, 0.35)) },
      { feature: 'warning_count',   value: warningCount,      importance: round2(rnd(0.10, 0.25)) },
      { feature: 'tuition_debt',    value: tuitionDebt ? 1:0, importance: round2(rnd(0.05, 0.18)) },
      { feature: 'failed_subjects', value: failedSubjects,    importance: round2(rnd(0.05, 0.15)) },
      { feature: 'absent_sessions', value: absentSessions,    importance: round2(rnd(0.03, 0.12)) },
    ].sort((a, b) => b.importance - a.importance),
    mainRiskFactors: RISK_FACTORS[riskLevel],
    recommendations: RECOMMENDATIONS[riskLevel],
    inputSnapshot: { gpa, warningCount, tuitionDebt, failedSubjects, absentSessions, hasScholarship },
    modelVersion: 'xgboost_v1',
    predictionSource: Math.random() < 0.7 ? 'ml_service' : 'rule_based',
    aiAnalysis: Math.random() < 0.5 ? pick(AI_ANALYSES) : undefined,
    createdAt: new Date(Date.now() - rnd(0, 30) * 86400000),
    updatedAt: new Date(),
  };
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function seed(opts = {}) {
  const { skipConnect = false } = opts;

  console.log('🌱 Student Dropout Prediction — Seed Script');
  console.log(`   MongoDB   : ${MONGO_URI}`);
  console.log(`   Students  : ${studentCount}`);
  console.log(`   Clean     : ${CLEAN}\n`);

  if (!skipConnect) {
    await mongoose.connect(MONGO_URI);
  }
  const db = mongoose.connection.db;

  const C = {
    users:       db.collection('users'),
    auths:       db.collection('auths'),
    faculties:   db.collection('faculties'),
    majors:      db.collection('majors'),
    classes:     db.collection('classes'),
    students:    db.collection('students'),
    academic:    db.collection('academic_records'),
    predictions: db.collection('prediction_results'),
  };

  // ── Clean ────────────────────────────────────────────────────────────────────
  if (CLEAN) {
    console.log('🗑️  Cleaning seed data (preserving admin)...');
    await C.users.deleteMany({ role: 'student' });
    const adminUser = await C.users.findOne({ role: 'admin' });
    if (adminUser) await C.auths.deleteMany({ userId: { $ne: adminUser._id } });
    await C.faculties.deleteMany({});
    await C.majors.deleteMany({});
    await C.classes.deleteMany({});
    await C.students.deleteMany({});
    await C.academic.deleteMany({});
    await C.predictions.deleteMany({});
    console.log('   ✓ Done\n');
  }

  // ── 1. Faculties ─────────────────────────────────────────────────────────────
  console.log('📂 Seeding Faculties...');
  const facultyMap = {};
  for (const f of FACULTIES_DATA) {
    const ex = await C.faculties.findOne({ code: f.code });
    if (ex) { facultyMap[f.code] = ex._id; continue; }
    const r = await C.faculties.insertOne({ ...f, status: 'active', createdAt: new Date(), updatedAt: new Date() });
    facultyMap[f.code] = r.insertedId;
  }
  console.log(`   ✓ ${FACULTIES_DATA.length} faculties\n`);

  // ── 2. Majors — upsert để đảm bảo luôn tồn tại dù đã có khoa từ trước ──────
  console.log('📋 Seeding Majors...');
  const majorMap = {};
  let majorCreated = 0, majorSkipped = 0;
  for (const m of MAJORS_DATA) {
    const facultyId = facultyMap[m.facultyCode];
    if (!facultyId) {
      console.warn(`   ⚠ Faculty code "${m.facultyCode}" not found — skipping major ${m.code}`);
      continue;
    }
    // Upsert: nếu chưa có thì tạo; nếu có rồi thì cập nhật facultyId + name (phòng data cũ thiếu)
    const ex = await C.majors.findOne({ code: m.code });
    if (ex) {
      // Đảm bảo facultyId được set đúng (phòng trường hợp seed cũ thiếu)
      await C.majors.updateOne({ _id: ex._id }, {
        $set: { facultyId, name: m.name, durationYears: m.durationYears, updatedAt: new Date() }
      });
      majorMap[m.code] = { _id: ex._id, facultyCode: m.facultyCode };
      majorSkipped++;
    } else {
      const r = await C.majors.insertOne({
        code: m.code, name: m.name,
        facultyId,
        durationYears: m.durationYears,
        status: 'active', createdAt: new Date(), updatedAt: new Date()
      });
      majorMap[m.code] = { _id: r.insertedId, facultyCode: m.facultyCode };
      majorCreated++;
    }
  }
  console.log(`   ✓ ${majorCreated} created, ${majorSkipped} updated — total ${MAJORS_DATA.length} majors\n`);

  // ── 3. Classes ────────────────────────────────────────────────────────────────
  console.log('🏫 Seeding Classes...');
  const classMap = {};
  const START_YEARS = [2020, 2021, 2022, 2023, 2024];
  const SUFFIXES    = ['A', 'B', 'C'];
  for (const mCode of Object.keys(majorMap)) {
    const { facultyCode } = majorMap[mCode];
    for (const yr of START_YEARS) {
      for (const suf of SUFFIXES) {
        const code = `${mCode}${yr}${suf}`;
        const ex = await C.classes.findOne({ code });
        if (ex) { classMap[code] = { _id: ex._id, majorCode: mCode, facultyCode, startYear: yr }; continue; }
        const r = await C.classes.insertOne({
          code, name: `Lớp ${mCode} ${yr}${suf}`,
          majorId: majorMap[mCode]._id,
          facultyId: facultyMap[facultyCode],
          academicYear: `${yr}-${yr + 4}`,
          startYear: yr, endYear: yr + 4, totalStudents: 0,
          status: yr <= 2020 ? 'graduated' : 'active',
          createdAt: new Date(), updatedAt: new Date()
        });
        classMap[code] = { _id: r.insertedId, majorCode: mCode, facultyCode, startYear: yr };
      }
    }
  }
  console.log(`   ✓ ${Object.keys(classMap).length} classes\n`);

  // ── 5. Students + Records + Predictions ──────────────────────────────────────
  console.log(`🎓 Seeding ${studentCount} Students...`);

  const adminUser = await C.users.findOne({ role: 'admin' });
  const adminId   = adminUser?._id;
  const classCodes = Object.keys(classMap);
  const STUDENT_PW = 'student123';

  // Per-faculty counters for unique code generation
  const counters = {};
  FACULTIES_DATA.forEach((f) => { counters[f.code] = 1; });

  let nStudents = 0, nRecords = 0, nPredictions = 0;

  for (let i = 0; i < studentCount; i++) {
    const classCode = pick(classCodes);
    const { _id: classId, majorCode, facultyCode, startYear } = classMap[classCode];
    const { _id: majorId } = majorMap[majorCode];
    const facultyId = facultyMap[facultyCode];

    const shortCode   = facultyCode.slice(0, 2).toUpperCase();
    const seq         = counters[facultyCode]++;
    const studentCode = `B${startYear % 100}D${shortCode}${String(seq).padStart(3, '0')}`;

    // Skip if duplicate
    if (await C.students.findOne({ studentCode })) continue;

    const isHighRisk = Math.random() < 0.30;
    const gender     = Math.random() < 0.48 ? 'female' : 'male';

    // Student user account
    const su = studentCode.toLowerCase();
    const se = `${su}@sv.vn`;
    let studentUserId;
    const exUser = await C.users.findOne({ username: su });
    if (!exUser) {
      const ur = await C.users.insertOne({
        name: makeName(gender), email: se, username: su,
        role: 'student', status: 'active', createdAt: new Date(), updatedAt: new Date()
      });
      studentUserId = ur.insertedId;
      const salt = generateSalt();
      await C.auths.insertOne({
        userId: studentUserId, email: se, username: su, salt,
        password: encryptPassword(STUDENT_PW, salt),
        provider: 'local', createdAt: new Date(), updatedAt: new Date()
      });
    } else {
      studentUserId = exUser._id;
    }

    // Student profile
    const profileData = makeStudentProfile({
      studentCode, gender, classId, majorId, facultyId,
      enrollmentYear: startYear, isHighRisk, userId: studentUserId
    });
    const sr = await C.students.insertOne(profileData);
    const studentId = sr.insertedId;
    nStudents++;

    // Link user → student
    await C.users.updateOne({ _id: studentUserId }, { $set: { studentId } });
    await C.classes.updateOne({ _id: classId }, { $inc: { totalStudents: 1 } });

    // Academic records
    if (profileData.currentSemester > 0) {
      const recs = makeAcademicRecords(studentId, startYear, profileData.currentSemester, isHighRisk);
      if (recs.length) { await C.academic.insertMany(recs); nRecords += recs.length; }
    }

    // Prediction (70% of students)
    if (Math.random() < 0.70 && adminId) {
      await C.predictions.insertOne(makePrediction(studentId, profileData, adminId));
      nPredictions++;
    }

    if ((i + 1) % 25 === 0 || i === studentCount - 1) {
      process.stdout.write(`\r   Progress: ${i + 1}/${studentCount} ...`);
    }
  }
  console.log();

  // ── Summary ───────────────────────────────────────────────────────────────────
  const studying    = await C.students.countDocuments({ status: 'studying' });
  const droppedOut  = await C.students.countDocuments({ status: 'dropped_out' });
  const highRisk    = await C.predictions.countDocuments({ riskLevel: { $in: ['high', 'critical'] } });

  console.log('\n═══════════════════════════════════════════════════');
  console.log('✅  SEED COMPLETE');
  console.log('───────────────────────────────────────────────────');
  console.log(`   Faculties        : ${await C.faculties.countDocuments()}`);
  console.log(`   Majors           : ${await C.majors.countDocuments()}`);
  console.log(`   Classes          : ${await C.classes.countDocuments()}`);
  console.log(`   Teachers         : removed (no teacher role)`);
  console.log(`   Students         : ${nStudents}`);
  console.log(`     ├─ Studying    : ${studying}`);
  console.log(`     └─ Dropped out : ${droppedOut}`);
  console.log(`   Academic Records : ${nRecords}`);
  console.log(`   Predictions      : ${nPredictions}`);
  console.log(`     └─ High risk   : ${highRisk}`);
  console.log('───────────────────────────────────────────────────');
  console.log('   Passwords:');
  console.log('   👨‍💼 Admin   : admin@yopmail.com  / adminadmin');
  console.log('   🎓 Student : <code>@sv.vn         / student123');
  console.log('═══════════════════════════════════════════════════\n');

  if (!skipConnect) {
    await mongoose.disconnect();
  }
}

// Export function cho script.js wrapper
module.exports = async function () {
  // Khi gọi qua script.js, mongoose đã connect sẵn
  // Gọi seed nhưng bỏ qua connect/disconnect (wrapper đã handle)
  await seed({ skipConnect: true });
};

// Tự chạy khi gọi trực tiếp: node scripts/seed.js
if (require.main === module) {
  seed().catch((err) => {
    console.error('\n❌ Seed failed:', err.message);
    process.exit(1);
  });
}
