import { ConfigService } from '@nestjs/config';
import { EmailProvider } from './email.provider';
export declare class ResendEmailProvider implements EmailProvider {
    private readonly config;
    constructor(config: ConfigService);
    send(to: string, subject: string, text: string): Promise<void>;
}
