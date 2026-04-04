import { BadRequestException, Injectable } from '@nestjs/common';
import { SettingService } from '../settings/services/setting.service';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface SendMailOptions {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  replyTo?: string;
  cc?: string | string[];
  bcc?: string | string[];
}

function getSettingValue<T = string | number>(settings: { key: string; value: any }[], key: string): T | undefined {
  const s = settings.find((x) => x.key === key);
  return s?.value != null ? (s.value as T) : undefined;
}

async function isSmtpEnabled(settingService: SettingService): Promise<boolean> {
  const settings = await settingService.findByGroupAll('smtp');
  const list = settings.map((s: any) => ({ key: s.key, value: s.value }));
  const enabled = getSettingValue<boolean>(list, 'smtp_enabled');
  return enabled === true;
}

@Injectable()
export class EmailService {
  constructor(private readonly settingService: SettingService) {}

  private async getTransporter(): Promise<Transporter> {
    const enabled = await isSmtpEnabled(this.settingService);
    if (!enabled) {
      throw new BadRequestException('SMTP is disabled. Enable it in Admin settings to send email.');
    }
    const settings = await this.settingService.findByGroupAll('smtp');
    const list = settings.map((s: any) => ({ key: s.key, value: s.value }));

    const host = String(getSettingValue(list, 'smtp_host') ?? 'smtp.gmail.com');
    const port = Number(getSettingValue(list, 'smtp_port') ?? 587);
    const user = getSettingValue(list, 'smtp_user');
    const pass = getSettingValue(list, 'smtp_pass');

    if (!user || !pass) {
      throw new Error(
        'SMTP credentials not configured. Run migration "smtp-settings" and set smtp_user, smtp_pass in settings.'
      );
    }

    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user: String(user),
        pass: String(pass)
      }
    });
  }

  private async getMailFrom(): Promise<string> {
    const settings = await this.settingService.findByGroupAll('smtp');
    const list = settings.map((s: any) => ({ key: s.key, value: s.value }));
    const from = getSettingValue(list, 'mail_from');
    return from != null ? String(from) : 'noreply@example.com';
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    const enabled = await isSmtpEnabled(this.settingService);
    if (!enabled) {
      throw new BadRequestException('SMTP is disabled. Enable it in Admin settings to send email.');
    }
    const from = await this.getMailFrom();
    const to = Array.isArray(options.to) ? options.to : [options.to];
    const transport = await this.getTransporter();

    await transport.sendMail({
      from,
      to,
      subject: options.subject,
      text: options.text,
      html: options.html,
      replyTo: options.replyTo,
      cc: options.cc,
      bcc: options.bcc
    });
  }

  async verifyConnection(): Promise<boolean> {
    try {
      const enabled = await isSmtpEnabled(this.settingService);
      if (!enabled) return false;
      const transport = await this.getTransporter();
      await transport.verify();
      return true;
    } catch {
      return false;
    }
  }
}
