import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import { EmailProvider } from './email.provider';

@Injectable()
export class GmailEmailProvider implements EmailProvider {
  constructor(private readonly config: ConfigService) {}

  async send(to: string, subject: string, text: string): Promise<void> {
    const user = this.config.getOrThrow<string>('GMAIL_USER');
    const appPassword = this.config
      .getOrThrow<string>('GMAIL_APP_PASSWORD')
      .replace(/\s/g, '');

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass: appPassword },
    });

    try {
      await transporter.sendMail({
        from: {
          name: this.config.get<string>('EMAIL_FROM_NAME', 'G-Educ'),
          address: user,
        },
        to,
        subject,
        text,
      });
    } catch {
      throw new InternalServerErrorException('Failed to send email via Gmail.');
    } finally {
      transporter.close();
    }
  }
}
