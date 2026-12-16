import { EmailProvider } from './email.provider';
export declare class DevEmailProvider implements EmailProvider {
    private readonly logger;
    send(to: string, subject: string, text: string): Promise<void>;
}
