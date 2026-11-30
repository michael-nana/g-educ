import { PrismaService } from "../../../prisma/prisma.service";
import { NotificationsService } from "./notifications.service";
import type { CreateAnnouncementDto } from "../dto/create-announcement.dto";
import type { AuthenticatedUser } from "../../auth/decorators/current-user.decorator";
export declare class AnnouncementsService {
    private readonly prisma;
    private readonly notificationsService;
    constructor(prisma: PrismaService, notificationsService: NotificationsService);
    create(dto: CreateAnnouncementDto, user: AuthenticatedUser): Promise<{
        announcementId: `${string}-${string}-${string}-${string}-${string}`;
        sentAt: Date;
        created: number;
        pushSent: number;
        message: string;
    }>;
    history(): Promise<{
        id: string;
        title: string;
        body: string;
        classId: string | null;
        audience: string;
        created: number;
        pushSent: number;
        sentAt: Date;
    }[]>;
    private notifyAllStudents;
}
