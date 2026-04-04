# 🎓 Student Dropout Prediction System

Hệ thống dự đoán nguy cơ bỏ học của sinh viên, tích hợp Machine Learning (XGBoost + SHAP), AI tư vấn học vụ (GPT-4o + RAG), và dashboard quản trị toàn diện.

---

## 📋 Mục lục

- [Kiến trúc hệ thống](#-kiến-trúc-hệ-thống)
- [Công nghệ sử dụng](#️-công-nghệ-sử-dụng)
- [Cấu trúc dự án](#-cấu-trúc-dự-án)
- [Yêu cầu hệ thống](#-yêu-cầu-hệ-thống)
- [Cài đặt & Khởi động](#-cài-đặt--khởi-động)
- [Cấu hình môi trường](#-cấu-hình-môi-trường)
- [Tính năng chính](#-tính-năng-chính)
- [API Documentation](#-api-documentation)

---

## 🏗 Kiến trúc hệ thống

```
┌──────────────────────────────┐     ┌──────────────────────────────┐
│   Admin Dashboard            │     │   Student Portal (User)      │
│   Next.js · Port 5003        │     │   Next.js · Port 5002        │
└──────────────┬───────────────┘     └──────────────┬───────────────┘
               │ HTTP REST                          │ HTTP REST
               └──────────────────┬─────────────────┘
                                  │
               ┌──────────────────▼────────────────────────┐
               │          Backend API · Port 5001          │
               │            NestJS + TypeScript            │
               │                                           │
               │  Student │ Class │ Faculty │ Major        │
               │  Auth │ User │ Prediction │ AI-Consultant │
               │  Academic-Record │ Reports │ File │ Email │
               └─────┬────────────────────┬────────────────┘
                     │ Mongoose           │ HTTP
          ┌──────────▼───────┐    ┌────────▼──────────────┐
          │   MongoDB        │    │   ML Service          │
          │   Port 27017     │    │   FastAPI · Port 8000 │
          └──────────────────┘    │   XGBoost + SHAP      │
          ┌──────────────────┐    └───────────────────────┘
          │   Redis          │
          │   Port 6379      │         OpenAI API
          └──────────────────┘    (GPT-4o + Embeddings)
```

---

## 🛠️ Công nghệ sử dụng

### Backend API (`/api`)
| Công nghệ | Phiên bản | Mục đích |
|---|---|---|
| Node.js | ≥ 20 LTS | Runtime |
| NestJS | 10.x | Web framework |
| TypeScript | 5.x | Type safety |
| MongoDB | 6.x | Database chính |
| Mongoose | 8.x | ODM MongoDB |
| Redis | 7.x | Cache & Session |
| BullMQ | 5.x | Background jobs |
| OpenAI SDK | 6.x | GPT-4o + Embeddings |
| Passport JWT | — | Authentication |
| Swagger | — | API Documentation |
| Socket.IO | 4.x | Real-time events |

### ML Service (`/ml-service`)
| Công nghệ | Phiên bản | Mục đích |
|---|---|---|
| Python | ≥ 3.10 | Runtime |
| FastAPI | 0.100–0.115 | REST API |
| Uvicorn | 0.23–0.32 | ASGI Server |
| XGBoost | 2.0–2.1 | ML Model |
| scikit-learn | 1.3–1.5 | Preprocessing |
| SHAP | 0.44–0.46 | Model explainability |
| pandas | 2.0–2.2 | Data processing |
| numpy | 1.24–2.1 | Numerical computing |
| pydantic | 2.x | Data validation |

### Admin Dashboard (`/admin`) & Student Portal (`/user`)
| Công nghệ | Phiên bản | Mục đích |
|---|---|---|
| Next.js | 15.x | React framework |
| React | 19.x | UI library |
| TypeScript | 5.x | Type safety |
| TailwindCSS | 3.x | Styling |
| SWR | 2.x | Data fetching & caching |
| lucide-react | 0.535 | Icons |
| Zustand | 5.x | State management |
| Framer Motion | 12.x | Animations |
| Axios | 1.x | HTTP client |

---

## 📁 Cấu trúc dự án

```
student-dropout-prediction/
├── api/                        # Backend NestJS
│   ├── src/
│   │   ├── modules/
│   │   │   ├── academic-record/  # Kết quả học kỳ
│   │   │   ├── ai-consultant/    # AI tư vấn (RAG + GPT-4o)
│   │   │   ├── auth/             # Xác thực JWT
│   │   │   ├── backup/           # Sao lưu dữ liệu
│   │   │   ├── class/            # Quản lý lớp học
│   │   │   ├── email/            # Gửi email
│   │   │   ├── faculty/          # Quản lý khoa
│   │   │   ├── file/             # Upload file
│   │   │   ├── major/            # Quản lý ngành
│   │   │   ├── prediction/       # Dự báo nguy cơ bỏ học
│   │   │   ├── settings/         # Cài đặt hệ thống
│   │   │   ├── student/          # Quản lý sinh viên
│   │   │   ├── user/             # Quản lý người dùng
│   │   │   └── websocket/        # Real-time
│   │   └── kernel/               # Core utilities
│   └── scripts/
│       └── seed.js               # Seed dữ liệu mẫu
│
├── admin/                      # Admin Dashboard (Next.js)
│   └── pages/
│       ├── dashboard/           # Trang chủ admin (KPIs, biểu đồ)
│       ├── students/            # CRUD sinh viên, Import/Export CSV
│       ├── classes/             # Quản lý lớp học
│       ├── faculties/           # Quản lý khoa & ngành
│       ├── prediction/          # Dự báo nguy cơ từng sinh viên
│       ├── reports/             # Báo cáo & thống kê
│       ├── ai-chat/             # Tư vấn AI (Admin)
│       ├── users/               # Quản lý tài khoản
│       └── settings/            # Cài đặt hệ thống
│
├── user/                       # Student Portal (Next.js)
│   └── pages/
│       ├── index.tsx            # Dashboard sinh viên (GPA, tín chỉ, cảnh báo)
│       ├── user/profile.tsx     # Hồ sơ & kết quả học tập
│       ├── user/ai-chat.tsx     # Tư vấn AI học vụ
│       ├── user/settings.tsx    # Cài đặt & đổi mật khẩu
│       └── auth/                # Đăng nhập / Đăng ký
│
├── ml-service/                 # Python ML Service
│   ├── main.py                  # FastAPI entry point
│   ├── model/                   # XGBoost model files
│   └── requirements.txt
│
├── env/                        # Environment templates
│   ├── api.env.example
│   ├── admin.env.example
│   └── user.env.example
│
├── ecosystem.config.js         # PM2 production config
├── package.json                # Yarn workspace root
└── README.md
```

---

## 💻 Yêu cầu hệ thống

| Công cụ | Phiên bản tối thiểu |
|---|---|
| Node.js | 20 LTS |
| Yarn | 1.22+ |
| Python | 3.10+ |
| MongoDB | 6.0+ |
| Redis | 7.0+ |

---

## 🚀 Cài đặt & Khởi động

### 1. Clone và cài đặt dependencies

```bash
git clone <repository-url>
cd student-dropout-prediction

# Cài Node.js dependencies (tất cả workspace)
yarn install

# Cài Python dependencies cho ML Service
cd ml-service
python -m venv venv
source venv/bin/activate      # macOS/Linux
# venv\Scripts\activate       # Windows
pip install -r requirements.txt
cd ..
```

### 2. Cấu hình môi trường

```bash
# Copy file env mẫu
cp env/api.env.example api/.env
cp env/admin.env.example admin/.env
cp env/user.env.example user/.env
```

Chỉnh sửa từng file `.env` theo môi trường của bạn (xem chi tiết bên dưới).

### 3. Khởi động services

Mở **4 terminal** và chạy từng lệnh:

```bash
# Terminal 1 — Backend API (port 5001)
yarn dev:api

# Terminal 2 — Admin Dashboard (port 5003)
yarn dev:admin

# Terminal 3 — Student Portal (port 5004)
yarn dev:user

# Terminal 4 — ML Service (port 8000)
yarn dev:ml
```

Hoặc chạy từng service trực tiếp:

```bash
# API
cd api && yarn dev

# Admin
cd admin && yarn dev

# User
cd user && yarn dev

# ML Service
cd ml-service
source venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 4. Seed dữ liệu mẫu (tùy chọn)

```bash
cd api
node scripts/seed.js
```

### 5. Truy cập ứng dụng

| Service | URL |
|---|---|
| Student Portal | http://localhost:5002 |
| Admin Dashboard | http://localhost:5003 |
| Backend API | http://localhost:5001 |
| API Docs (Swagger) | http://localhost:5001/api-docs |
| ML Service | http://localhost:8000 |
| ML Docs | http://localhost:8000/docs |

---

## ⚙️ Cấu hình môi trường

### `api/.env`

```env
# Application
NODE_ENV=development
HTTP_PORT=5001
BASE_URL=http://localhost:5001
USER_URL=http://localhost:5002
ADMIN_URL=http://localhost:5003

# Database
MONGO_URI=mongodb://localhost:27017/student-dropout-prediction

# Redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_DB=0
REDIS_PASSWORD=
REDIS_PREFIX=student-dropout-prediction:
REDIS_SERVER_TYPE=single

# JWT
JWT_SECRET=your-jwt-secret-key-change-in-production
JWT_EXPIRATION=7d

# OpenAI (cho AI Consultant)
OPENAI_API_KEY=sk-...

# File Upload
MAX_FILE_SIZE=104857600
UPLOAD_DIR=public/uploads
```

### `admin/.env`

```env
NODE_ENV=development
PORT=5003
API_ENDPOINT=http://localhost:5001
API_SERVER_ENDPOINT=http://localhost:5001
SITE_URL=http://localhost:5003
USER_URL=http://localhost:5002
NEXT_PUBLIC_SOCKET_ENDPOINT=http://localhost:5001
```

### `user/.env`

```env
NODE_ENV=development
PORT=5002
API_ENDPOINT=http://localhost:5001
API_SERVER_ENDPOINT=http://localhost:5001
SITE_URL=http://localhost:5002
NEXT_PUBLIC_SOCKET_ENDPOINT=http://localhost:5001
```

---

## ✨ Tính năng chính

### 🏫 Admin Dashboard (`/admin`)

| Tính năng | Mô tả |
|---|---|
| **Dashboard tổng quan** | 8 KPI cards, biểu đồ phân bố nguy cơ, cảnh báo học vụ, GPA |
| **Quản lý sinh viên** | CRUD đầy đủ, Import/Export CSV, tìm kiếm & lọc đa tiêu chí |
| **Thêm sinh viên** | 2 chế độ: Thủ công (form) và Tự động (bulk generate + tự tạo tài khoản) |
| **Quản lý lớp học** | Tạo/sửa/xóa lớp học, gắn khoa & ngành |
| **Quản lý khoa & ngành** | CRUD khoa, CRUD ngành theo khoa |
| **Dự báo nguy cơ** | Kết quả XGBoost + SHAP explanation từng sinh viên |
| **Báo cáo & thống kê** | Phân tích dropout, GPA, tài chính, xu hướng |
| **Tư vấn AI** | Chat GPT-4o với context sinh viên cụ thể |
| **Quản lý người dùng** | Xem, tìm kiếm tài khoản |
| **Cài đặt hệ thống** | General, Auth, AI, Email, Backup |

### 🎓 Student Portal (`/user`)

| Tính năng | Mô tả |
|---|---|
| **Dashboard sinh viên** | GPA, tín chỉ tích lũy, cảnh báo học vụ, học phí |
| **Hồ sơ sinh viên** | Thông tin cá nhân, học tập, kết quả từng học kỳ |
| **Tư vấn AI** | Chat với AI về học vụ, cá nhân hóa theo hồ sơ sinh viên |
| **Cài đặt** | Cập nhật tên hiển thị, đổi mật khẩu |

### 🤖 ML Service (`/ml-service`)

| Tính năng | Mô tả |
|---|---|
| **Dự báo nguy cơ** | XGBoost model với 20+ features học vụ, tài chính, cá nhân |
| **SHAP Explanations** | Giải thích tác động từng yếu tố lên kết quả dự báo |
| **Batch prediction** | Dự báo hàng loạt nhiều sinh viên cùng lúc |
| **RAG Consultant** | Tư vấn học vụ dựa trên hồ sơ sinh viên + GPT-4o |

### 📊 Import / Export CSV

File CSV xuất ra gồm **28 cột** đầy đủ:

```
Mã sinh viên, Họ và tên, Giới tính, Ngày sinh, Điện thoại, Email,
Lớp, Ngành, Khoa, Năm nhập học,
GPA, GPA HK1, GPA HK2, Tín chỉ tích lũy, Tín chỉ yêu cầu,
Môn không qua, Môn học lại, Buổi vắng, Cảnh báo học vụ,
Học bổng, Nợ học phí, Số tiền nợ HP,
SV chính sách, Hộ nghèo, Khu vực,
Trạng thái, Ngày bỏ học, Lý do bỏ học
```

> ⚠️ File CSV xuất ra có BOM UTF-8, đọc đúng tiếng Việt trên Excel và Google Sheets.

---

## 📖 API Documentation

Sau khi khởi động backend, truy cập Swagger UI:

```
http://localhost:5001/api-docs
```

Các nhóm API chính:

| Prefix | Mô tả |
|---|---|
| `POST /auth/login` | Đăng nhập |
| `GET /admin/students` | Danh sách sinh viên (filter, search, pagination) |
| `POST /admin/students` | Tạo sinh viên mới (tự tạo tài khoản) |
| `POST /admin/students/bulk-generate` | Tạo hàng loạt sinh viên tự động |
| `POST /admin/students/import-csv` | Import sinh viên từ CSV |
| `GET /admin/students/stats/overview` | Thống kê tổng quan |
| `GET /admin/students/high-risk` | Danh sách sinh viên nguy cơ cao |
| `GET /students/me` | Hồ sơ sinh viên đang đăng nhập |
| `PUT /users/me/change-password` | Đổi mật khẩu (có xác thực mật khẩu cũ) |
| `POST /prediction/:studentId` | Dự báo nguy cơ bỏ học |
| `POST /ai-consultant/chat` | Chat với AI tư vấn |
| `GET /admin/classes` | Danh sách lớp học |
| `GET /admin/faculties` | Danh sách khoa |
| `GET /admin/majors` | Danh sách ngành |
| `GET /admin/reports` | Báo cáo tổng hợp |

---

## 🚢 Production Deployment

Sử dụng PM2:

```bash
# Build tất cả
cd api && yarn build
cd ../admin && yarn build
cd ../user && yarn build

# Khởi động với PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

Config PM2 (`ecosystem.config.js`) quản lý 3 processes:
- `student-dropout-prediction-api` — NestJS API (port 5001)
- `student-dropout-prediction-admin` — Admin Next.js (port 5003)
- `student-dropout-prediction-user` — User Next.js (port 5002)

---

## 🗂️ Database Schema (tóm tắt)

| Collection | Mô tả |
|---|---|
| `students` | Hồ sơ sinh viên (28+ fields: GPA, tín chỉ, cảnh báo, tài chính...) |
| `users` | Tài khoản đăng nhập (liên kết 1-1 với student) |
| `auths` | Thông tin xác thực (password hash, salt) |
| `classes` | Lớp học |
| `faculties` | Khoa |
| `majors` | Ngành học |
| `academicrecords` | Kết quả từng học kỳ |
| `predictions` | Lịch sử dự báo nguy cơ |

---

## 🔐 Phân quyền

| Role | Quyền truy cập |
|---|---|
| `admin` | Full access Admin Dashboard |
| `user` | Student Portal (chỉ xem dữ liệu của bản thân) |

---

## 📝 License

MIT © 2026 Student Dropout Prediction System
