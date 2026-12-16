import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DevEmailProvider } from './dev-email.provider';
import { ResendEmailProvider } from './resend-email.provider';
import { GmailEmailProvider } from './gmail-email.provider';

export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');

@Module({
  providers: [
    DevEmailProvider,
    ResendEmailProvider,
    GmailEmailProvider,
    {
      provide: EMAIL_PROVIDER,
      inject: [ConfigService, DevEmailProvider, ResendEmailProvider, GmailEmailProvider],
      useFactory: (
        config: ConfigService,
        dev: DevEmailProvider,
        resend: ResendEmailProvider,
        gmail: GmailEmailProvider,
      ) => {
        const provider = config.get<string>('EMAIL_PROVIDER', 'console');
        if (provider === 'resend') return resend;
        if (provider === 'gmail') return gmail;
        return dev;
      },
    },
  ],
  exports: [EMAIL_PROVIDER],
})
export class EmailModule {}
