import { Injectable, Logger } from '@nestjs/common';
import { EmailProvider } from './email.provider';

@Injectable()
export class DevEmailProvider implements EmailProvider {
  private readonly logger = new Logger(DevEmailProvider.name);

  async send(to: string, subject: string, text: string): Promise<void> {
    this.logger.warn(`Email de développement vers ${to} | ${subject} | ${text}`);
  }
}
