
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ClsModule } from 'nestjs-cls';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { validateEnvironment } from './common/config/environment.validation';
import { EmailModule } from './common/email/email.module';
import { ContextClsModule } from './common/cls/cls.module';
import { ScheduleModule } from '@nestjs/schedule';

import { PrismaModule } from './prisma/prisma.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { AuditModule } from './modules/audit/audit.module';
import { AcademicsModule } from './modules/academics/academics.module';
import { UsersModule } from './modules/users/users.module';
import { GamificationModule } from './modules/gamification/gamification.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { CoursesModule } from './modules/courses/courses.module';
import { AssessmentsModule } from './modules/assessments/assessments.module';
import { EventsModule } from './modules/events/events.module';
import { PlannerModule } from './modules/planner/planner.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ProgressModule } from './modules/progress/progress.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
    }),
    ThrottlerModule.forRoot([{
      ttl: Number(process.env.RATE_LIMIT_TTL_MS ?? 60_000),
      limit: Number(process.env.RATE_LIMIT_MAX ?? 30),
    }]),

    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        setup: (cls, req) => {
          cls.set('ipAddress', req.ip);
        },
      },
    }),

    PrismaModule,
    EmailModule,
    ContextClsModule,
    AuthModule,
    AuditModule,
    AcademicsModule,
    UsersModule,
    GamificationModule,
    ScheduleModule.forRoot(),
    NotificationsModule,
    CoursesModule,
    AssessmentsModule,
    EventsModule,
    PlannerModule,
    DashboardModule,
    ProgressModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    
  ],
})
export class AppModule {}
