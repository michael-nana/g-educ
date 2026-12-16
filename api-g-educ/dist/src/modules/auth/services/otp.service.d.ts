import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import type { EmailProvider } from '../../../common/email/email.provider';
import { OtpPurpose } from '../../../generated/prisma/client';
export declare class OtpService {
    private readonly prisma;
    private readonly jwtService;
    private readonly configService;
    private readonly emailProvider;
    constructor(prisma: PrismaService, jwtService: JwtService, configService: ConfigService, emailProvider: EmailProvider);
    private hashCode;
    private generateCode;
    requestCode(rawEmail: string, purpose: OtpPurpose): Promise<void>;
    verifyCode(rawEmail: string, code: string, purpose: OtpPurpose): Promise<string | null>;
}
