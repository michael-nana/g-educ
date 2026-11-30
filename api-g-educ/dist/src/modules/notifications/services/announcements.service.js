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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnnouncementsService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const client_1 = require("../../../generated/prisma/client");
const prisma_service_1 = require("../../../prisma/prisma.service");
const notifications_service_1 = require("./notifications.service");
let AnnouncementsService = class AnnouncementsService {
    prisma;
    notificationsService;
    constructor(prisma, notificationsService) {
        this.prisma = prisma;
        this.notificationsService = notificationsService;
    }
    async create(dto, user) {
        const payload = {
            type: client_1.NotificationType.SYSTEME,
            title: dto.title,
            body: dto.body,
            ...(dto.data && { data: dto.data }),
        };
        const result = dto.classId
            ? await this.notificationsService.notifyClass(dto.classId, payload)
            : await this.notifyAllStudents(payload);
        const announcementId = (0, node_crypto_1.randomUUID)();
        const sentAt = new Date();
        await this.prisma.auditLog.create({
            data: {
                userId: user.id,
                role: client_1.Role.ADMINISTRATEUR,
                action: "ANNOUNCEMENT_SENT",
                entityType: "ANNOUNCEMENT",
                entityId: announcementId,
                after: {
                    title: dto.title,
                    body: dto.body,
                    classId: dto.classId ?? null,
                    audience: dto.classId ? "CLASSE" : "TOUS_LES_ELEVES",
                    created: result.created,
                    pushSent: result.pushSent,
                },
                createdAt: sentAt,
            },
        });
        return {
            message: dto.classId
                ? "Annonce envoyée à la classe."
                : "Annonce envoyée à tous les élèves.",
            ...result,
            announcementId,
            sentAt,
        };
    }
    async history() {
        const rows = await this.prisma.auditLog.findMany({
            where: {
                action: "ANNOUNCEMENT_SENT",
                entityType: "ANNOUNCEMENT",
            },
            orderBy: { createdAt: "desc" },
            take: 25,
            select: { id: true, after: true, createdAt: true },
        });
        return rows.map((row) => {
            const details = row.after && typeof row.after === "object" && !Array.isArray(row.after)
                ? row.after
                : {};
            return {
                id: row.id.toString(),
                title: String(details.title ?? ""),
                body: String(details.body ?? ""),
                classId: typeof details.classId === "string" ? details.classId : null,
                audience: String(details.audience ?? ""),
                created: Number(details.created ?? 0),
                pushSent: Number(details.pushSent ?? 0),
                sentAt: row.createdAt,
            };
        });
    }
    async notifyAllStudents(payload) {
        const students = await this.prisma.user.findMany({
            where: {
                role: client_1.Role.ELEVE,
                status: client_1.UserStatus.ACTIF,
                anonymizedAt: null,
            },
            select: { id: true },
        });
        return this.notificationsService.notifyUsers(students.map((student) => student.id), payload);
    }
};
exports.AnnouncementsService = AnnouncementsService;
exports.AnnouncementsService = AnnouncementsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        notifications_service_1.NotificationsService])
], AnnouncementsService);
//# sourceMappingURL=announcements.service.js.map