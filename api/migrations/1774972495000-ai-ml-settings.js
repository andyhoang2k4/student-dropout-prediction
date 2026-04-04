const { DB, COLLECTION } = require('./lib');

/**
 * Migration: AI & ML Service Settings
 * Adds configuration for OpenAI integration and Python ML Service.
 *
 * Run: yarn migrate (or yarn migrate:up)
 * Rollback: yarn migrate:down
 */

const AI_SETTINGS = [
  // ─── OpenAI ──────────────────────────────────────────────────────────────
  {
    key: 'openai_api_key',
    value: '',
    name: 'OpenAI API Key',
    description: 'Secret key từ platform.openai.com. Bắt đầu bằng "sk-...".',
    type: 'password',
    group: 'ai',
    ordering: 0,
    visible: true,
    editable: true,
    public: false
  },
  {
    key: 'openai_chat_model',
    value: 'gpt-4o-mini',
    name: 'Chat Model (GPT)',
    description: 'Model GPT dùng cho chat AI & phân tích sinh viên. Khuyên dùng gpt-4o-mini (rẻ hơn) hoặc gpt-4o (mạnh hơn).',
    type: 'select',
    group: 'ai',
    ordering: 1,
    visible: true,
    editable: true,
    public: false,
    options: [
      { label: 'GPT-4o Mini (Fast & Cheap ⭐)', value: 'gpt-4o-mini' },
      { label: 'GPT-4o (Powerful)', value: 'gpt-4o' },
      { label: 'GPT-4 Turbo', value: 'gpt-4-turbo' },
      { label: 'GPT-3.5 Turbo (Legacy)', value: 'gpt-3.5-turbo' }
    ]
  },
  {
    key: 'openai_embedding_model',
    value: 'text-embedding-3-small',
    name: 'Embedding Model',
    description: 'Model tạo vector embeddings phục vụ RAG search. text-embedding-3-small là lựa chọn tối ưu về chi phí.',
    type: 'select',
    group: 'ai',
    ordering: 2,
    visible: true,
    editable: true,
    public: false,
    options: [
      { label: 'text-embedding-3-small (Recommended ⭐)', value: 'text-embedding-3-small' },
      { label: 'text-embedding-3-large (Higher accuracy)', value: 'text-embedding-3-large' },
      { label: 'text-embedding-ada-002 (Legacy)', value: 'text-embedding-ada-002' }
    ]
  },
  {
    key: 'openai_max_tokens',
    value: 2000,
    name: 'Max Tokens (Response)',
    description: 'Số token tối đa cho mỗi phản hồi của model. Tăng để có câu trả lời dài hơn (tốn tiền hơn).',
    type: 'number',
    group: 'ai',
    ordering: 3,
    visible: true,
    editable: true,
    public: false
  },
  {
    key: 'openai_temperature',
    value: 0.3,
    name: 'Temperature',
    description: 'Mức độ sáng tạo của model (0.0–1.0). Thấp = chính xác, cao = sáng tạo hơn. Khuyên: 0.2–0.4 cho phân tích.',
    type: 'number',
    group: 'ai',
    ordering: 4,
    visible: true,
    editable: true,
    public: false
  },
  {
    key: 'ai_rag_top_k',
    value: 5,
    name: 'RAG Top-K (Số sinh viên tương tự)',
    description: 'Số sinh viên tương tự được đưa vào context khi chat AI. Tăng = phong phú hơn nhưng tốn token hơn.',
    type: 'number',
    group: 'ai',
    ordering: 5,
    visible: true,
    editable: true,
    public: false
  },

  // ─── ML Service ──────────────────────────────────────────────────────────
  {
    key: 'ml_service_url',
    value: 'http://localhost:8000',
    name: 'ML Service URL',
    description: 'URL của Python FastAPI service chạy model XGBoost dự báo bỏ học.',
    type: 'text',
    group: 'ai',
    ordering: 10,
    visible: true,
    editable: true,
    public: false
  },
  {
    key: 'ml_service_enabled',
    value: true,
    name: 'Bật ML Service',
    description: 'Khi tắt, hệ thống sẽ sử dụng rule-based fallback thay vì model XGBoost.',
    type: 'boolean',
    group: 'ai',
    ordering: 11,
    visible: true,
    editable: true,
    public: false
  },
  {
    key: 'ml_prediction_threshold',
    value: 0.5,
    name: 'Ngưỡng dự báo (Prediction Threshold)',
    description: 'Xác suất tối thiểu để phân loại là "có nguy cơ bỏ học" (0.0–1.0). Mặc định: 0.5.',
    type: 'number',
    group: 'ai',
    ordering: 12,
    visible: true,
    editable: true,
    public: false
  }
];

async function upsertSetting(setting) {
  await DB.collection(COLLECTION.SETTING).updateOne(
    { key: setting.key },
    {
      $set: {
        ...setting,
        updatedAt: new Date()
      },
      $setOnInsert: {
        createdAt: new Date()
      }
    },
    { upsert: true }
  );
}

module.exports.up = async function up(next) {
  try {
    for (const setting of AI_SETTINGS) {
      await upsertSetting(setting);
      console.log(`  ✓ AI setting upserted: ${setting.key}`);
    }
    console.log('\n✅ AI & ML settings migration completed successfully.');
  } catch (e) {
    console.error('❌ AI settings migration error:', e);
  }
  next();
};

module.exports.down = async function down(next) {
  try {
    const keys = AI_SETTINGS.map((s) => s.key);
    await DB.collection(COLLECTION.SETTING).deleteMany({ key: { $in: keys } });
    console.log('✅ AI & ML settings removed (rollback complete).');
  } catch (e) {
    console.error('❌ AI settings rollback error:', e);
  }
  next();
};
