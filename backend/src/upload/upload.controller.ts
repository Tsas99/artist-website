import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ParseIntPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import { UploadService } from './upload.service';
import type { UploadedMediaFile } from './upload.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('upload')
export class UploadController {
  constructor(
    private readonly uploadService: UploadService,
  ) {}

  @Post('media')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 100 * 1024 * 1024,
      },
    }),
  )
  async uploadMedia(
    @UploadedFile() file?: UploadedMediaFile,
  ) {
    if (!file) {
      throw new BadRequestException(
        'No file was uploaded.',
      );
    }

    return this.uploadService.uploadMedia(file);
  }



@Post('signature')
@UseGuards(JwtAuthGuard)
createSignature(
  @Body('workId') workId: number | null | undefined,
  @Body('type') type: 'image' | 'video',
) {
  return this.uploadService.createSignedUpload(
    workId ?? null,
    type,
  );
}


@Post('confirm')
@UseGuards(JwtAuthGuard)
confirmUpload(
  @Body('publicId') publicId: string,
  @Body('type') type: 'image' | 'video',
) {
  return this.uploadService.confirmUploadedMedia(
    publicId,
    type,
  );
}


  @Delete('media')
  @UseGuards(JwtAuthGuard)
  async deleteMedia(
    @Body('publicId') publicId: string,
    @Body('type') type: 'image' | 'video',
  ) {
    if (!publicId) {
      throw new BadRequestException(
        'publicId is required.',
      );
    }

    if (type !== 'image' && type !== 'video') {
      throw new BadRequestException(
        'Invalid media type.',
      );
    }

    return this.uploadService.deleteMedia(
      publicId,
      type,
    );
  }
}