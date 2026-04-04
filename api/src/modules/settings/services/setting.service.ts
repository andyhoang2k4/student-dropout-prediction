import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Setting } from '../schemas/setting.schema';
import { UpdateSettingDto } from '../dtos/setting.dto';

@Injectable()
export class SettingService {
  constructor(@InjectModel(Setting.name) private settingModel: Model<Setting>) {}

  async findAll() {
    return this.settingModel.find({ visible: true }).sort({ ordering: 1 });
  }

  async findByGroup(group: string) {
    return this.settingModel.find({ group, visible: true }).sort({ ordering: 1 });
  }

  async findByGroupAll(group: string) {
    return this.settingModel.find({ group }).sort({ ordering: 1 });
  }

  async findByKey(key: string) {
    const setting = await this.settingModel.findOne({ key });
    if (!setting) {
      throw new NotFoundException(`Setting with key "${key}" not found`);
    }
    return setting;
  }

  async update(updateDto: UpdateSettingDto) {
    const setting = await this.settingModel.findOneAndUpdate(
      { key: updateDto.key },
      { value: updateDto.value, updatedAt: new Date() },
      { new: true, upsert: true }
    );
    return setting;
  }

  async bulkUpdate(settings: UpdateSettingDto[]) {
    const results = await Promise.all(
      settings.map(setting => this.update(setting))
    );
    return results;
  }

  async getPublicSettings() {
    return this.settingModel.find({ visible: true, public: true });
  }

  async getPublicSiteSettings(): Promise<{ site_name: string; site_logo: string; site_favicon: string }> {
    const settings = await this.settingModel
      .find({ group: 'general', key: { $in: ['site_name', 'site_logo', 'site_favicon'] }, visible: true })
      .lean();
    const map = new Map(settings.map((s: any) => [s.key, s.value != null ? String(s.value) : '']));
    return {
      site_name: map.get('site_name') ?? 'Student Dropout Prediction',
      site_logo: map.get('site_logo') ?? '',
      site_favicon: map.get('site_favicon') ?? ''
    };
  }

  async getPublicAuthSettings(): Promise<{
    enable_google_login: boolean;
    google_oauth_client_id: string;
  }> {
    const settings = await this.settingModel
      .find({
        key: { $in: ['enable_google_login', 'google_oauth_client_id'] },
        visible: true
      })
      .lean();
    const map = new Map(
      settings.map((s: any) => [s.key, s.value !== undefined && s.value !== null ? s.value : ''])
    );
    return {
      enable_google_login: map.get('enable_google_login') === true || map.get('enable_google_login') === 'true',
      google_oauth_client_id: String(map.get('google_oauth_client_id') ?? '')
    };
  }

  async getAiConfig(): Promise<{
    openaiApiKey: string;
    chatModel: string;
    embeddingModel: string;
    maxTokens: number;
    temperature: number;
    ragTopK: number;
    mlServiceUrl: string;
    mlServiceEnabled: boolean;
    mlPredictionThreshold: number;
  }> {
    const AI_KEYS = [
      'openai_api_key',
      'openai_chat_model',
      'openai_embedding_model',
      'openai_max_tokens',
      'openai_temperature',
      'ai_rag_top_k',
      'ml_service_url',
      'ml_service_enabled',
      'ml_prediction_threshold'
    ];
    const settings = await this.settingModel.find({ key: { $in: AI_KEYS } }).lean();
    const map = new Map(settings.map((s: any) => [s.key, s.value]));

    return {
      openaiApiKey: String(map.get('openai_api_key') ?? process.env.OPENAI_API_KEY ?? ''),
      chatModel: String(map.get('openai_chat_model') ?? 'gpt-4o-mini'),
      embeddingModel: String(map.get('openai_embedding_model') ?? 'text-embedding-3-small'),
      maxTokens: Number(map.get('openai_max_tokens') ?? 2000),
      temperature: Number(map.get('openai_temperature') ?? 0.3),
      ragTopK: Number(map.get('ai_rag_top_k') ?? 5),
      mlServiceUrl: String(map.get('ml_service_url') ?? process.env.ML_SERVICE_URL ?? 'http://localhost:8000'),
      mlServiceEnabled: map.get('ml_service_enabled') !== false && map.get('ml_service_enabled') !== 'false',
      mlPredictionThreshold: Number(map.get('ml_prediction_threshold') ?? 0.5)
    };
  }

  async getGoogleOAuthConfig(): Promise<{ enabled: boolean; clientId: string; clientSecret: string }> {
    const settings = await this.settingModel
      .find({
        key: { $in: ['enable_google_login', 'google_oauth_client_id', 'google_oauth_client_secret'] }
      })
      .lean();
    const map = new Map(
      settings.map((s: any) => [s.key, s.value !== undefined && s.value !== null ? s.value : ''])
    );
    return {
      enabled: map.get('enable_google_login') === true || map.get('enable_google_login') === 'true',
      clientId: String(map.get('google_oauth_client_id') ?? ''),
      clientSecret: String(map.get('google_oauth_client_secret') ?? '')
    };
  }
}

