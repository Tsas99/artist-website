
import { Module } from '@nestjs/common';

import { ProjectMediaService } from './project-media.service';
import { ProjectMediaController } from './project-media.controller';

import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { UploadModule } from '../upload/upload.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UploadModule,
  ],
  controllers: [
    ProjectMediaController,
  ],
  providers: [
    ProjectMediaService,
  ],
})
export class ProjectMediaModule {}
