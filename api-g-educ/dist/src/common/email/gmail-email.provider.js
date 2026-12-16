"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GmailEmailProvider = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const nodemailer_1 = __importDefault(require("nodemailer"));
let GmailEmailProvider = class GmailEmailProvider {
    config;
    constructor(config) {
        this.config = config;
    }
    async send(to, subject, text) {
        const user = this.config.getOrThrow('GMAIL_USER');
        const appPassword = this.config
            .getOrThrow('GMAIL_APP_PASSWORD')
            .replace(/\s/g, '');
        const transporter = nodemailer_1.default.createTransport({
            service: 'gmail',
            auth: { user, pass: appPassword },
        });
        try {
            await transporter.sendMail({
                from: {
                    name: this.config.get('EMAIL_FROM_NAME', 'G-Educ'),
                    address: user,
                },
                to,
                subject,
                text,
            });
        }
        catch {
            throw new common_1.InternalServerErrorException('Failed to send email via Gmail.');
        }
        finally {
            transporter.close();
        }
    }
};
exports.GmailEmailProvider = GmailEmailProvider;
exports.GmailEmailProvider = GmailEmailProvider = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], GmailEmailProvider);
//# sourceMappingURL=gmail-email.provider.js.map