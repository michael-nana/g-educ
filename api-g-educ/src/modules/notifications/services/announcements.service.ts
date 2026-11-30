import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";

import {
  NotificationType,
  Role,
  UserStatus,
} from "../../../generated/prisma/client";

import { PrismaService } from "../../../prisma/prisma.service";
import { NotificationsService } from "./notifications.service";
import type { CreateAnnouncementDto } from "../dto/create-announcement.dto";
import type { AuthenticatedUser } from "../../auth/decorators/current-user.decorator";

@Injectable()
export class AnnouncementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(dto: CreateAnnouncementDto, user: AuthenticatedUser) {
    const payload = {
      type: NotificationType.SYSTEME,
      title: dto.title,
      body: dto.body,
      ...(dto.data && { data: dto.data }),
    };

    const result = dto.classId
      ? await this.notificationsService.notifyClass(dto.classId, payload)
      : await this.notifyAllStudents(payload);

    const announcementId = randomUUID();
    const sentAt = new Date();
    await this.prisma.auditLog.create({
      data: {
        userId: user.id,
        role: Role.ADMINISTRATEUR,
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
      const details =
        row.after && typeof row.after === "object" && !Array.isArray(row.after)
          ? (row.after as Record<string, unknown>)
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

  private async notifyAllStudents(payload: {
    type: NotificationType;
    title: string;
    body: string;
    data?: Record<string, unknown>;
  }) {
    const students = await this.prisma.user.findMany({
      where: {
        role: Role.ELEVE,
        status: UserStatus.ACTIF,
        anonymizedAt: null,
      },
      select: { id: true },
    });

    return this.notificationsService.notifyUsers(
      students.map((student) => student.id),
      payload,
    );
  }
}