"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateEnvironment = validateEnvironment;
function validateEnvironment(environment) {
    const required = [
        'DATABASE_URL',
        'JWT_ACCESS_SECRET',
        'JWT_REFRESH_SECRET',
        'OTP_VERIFICATION_SECRET',
        'S3_ENDPOINT',
        'S3_REGION',
        'S3_BUCKET',
        'S3_ACCESS_KEY_ID',
        'S3_SECRET_ACCESS_KEY',
    ];
    const missing = required.filter((key) => !environment[key]?.trim());
    if (missing.length > 0) {
        throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }
    const emailProvider = environment.EMAIL_PROVIDER?.trim() || 'console';
    if (!['console', 'resend', 'gmail'].includes(emailProvider)) {
        throw new Error('EMAIL_PROVIDER must be console, resend, or gmail.');
    }
    if (emailProvider === 'gmail') {
        const missingGmailConfig = ['GMAIL_USER', 'GMAIL_APP_PASSWORD'].filter((key) => !environment[key]?.trim());
        if (missingGmailConfig.length > 0) {
            throw new Error(`Missing required Gmail environment variables: ${missingGmailConfig.join(', ')}`);
        }
    }
    if (emailProvider === 'resend') {
        const missingEmailConfig = ['RESEND_API_KEY', 'EMAIL_FROM'].filter((key) => !environment[key]?.trim());
        if (missingEmailConfig.length > 0) {
            throw new Error(`Missing required email environment variables: ${missingEmailConfig.join(', ')}`);
        }
    }
    if (environment.NODE_ENV === 'production' && emailProvider === 'console') {
        throw new Error('Production requires a real email provider (gmail or resend).');
    }
    return environment;
}
//# sourceMappingURL=environment.validation.js.map