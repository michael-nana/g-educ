"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailModule = exports.EMAIL_PROVIDER = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const dev_email_provider_1 = require("./dev-email.provider");
const resend_email_provider_1 = require("./resend-email.provider");
const gmail_email_provider_1 = require("./gmail-email.provider");
exports.EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');
let EmailModule = class EmailModule {
};
exports.EmailModule = EmailModule;
exports.EmailModule = EmailModule = __decorate([
    (0, common_1.Module)({
        providers: [
            dev_email_provider_1.DevEmailProvider,
            resend_email_provider_1.ResendEmailProvider,
            gmail_email_provider_1.GmailEmailProvider,
            {
                provide: exports.EMAIL_PROVIDER,
                inject: [config_1.ConfigService, dev_email_provider_1.DevEmailProvider, resend_email_provider_1.ResendEmailProvider, gmail_email_provider_1.GmailEmailProvider],
                useFactory: (config, dev, resend, gmail) => {
                    const provider = config.get('EMAIL_PROVIDER', 'console');
                    if (provider === 'resend')
                        return resend;
                    if (provider === 'gmail')
                        return gmail;
                    return dev;
                },
            },
        ],
        exports: [exports.EMAIL_PROVIDER],
    })
], EmailModule);
//# sourceMappingURL=email.module.js.map