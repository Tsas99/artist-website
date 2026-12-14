
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import {
  UploadService,
  type UploadedMediaFile,
} from '../upload/upload.service';

import { CreateWorkMediaDto } from './dto/create-work-media.dto';
import { UpdateWorkMediaDto } from './dto/update-work-media.dto';

@Injectable()
export class WorkMediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {}

  // ==========================================
  // CONFIRM SIGNED CLOUDINARY UPLOAD
  // ==========================================

  async confirmAndCreate(
    workId: number,
    publicId: string,
    type: 'image' | 'video',
  ) {
    if (!Number.isInteger(workId) || workId <= 0) {
      throw new BadRequestException(
        'Invalid work ID.',
      );
    }

    if (
      typeof publicId !== 'string' ||
      !publicId.startsWith('artist-website/') ||
      (type !== 'image' && type !== 'video')
    ) {
      throw new BadRequestException(
        'Invalid upload information.',
      );
    }

    const intent =
      await this.prisma.mediaUploadIntent.findUnique({
        where: { publicId },
      });

    if (
      !intent ||
      intent.workId !== workId ||
      intent.type !== type ||
      intent.usedAt !== null ||
      intent.expiresAt < new Date()
    ) {
      throw new BadRequestException(
        'Upload permission is invalid or expired.',
      );
    }

    const work =
      await this.prisma.work.findUnique({
        where: { id: workId },
        select: { id: true },
      });

    if (!work) {
      throw new NotFoundException(
        'Work not found.',
      );
    }

    const uploaded =
      await this.uploadService.verifyUploadedMedia(
        publicId,
        type,
      );

    // Check for existing registration.

    const existing =
      await this.prisma.workMedia.findUnique({
        where: { publicId },
      });

    if (existing) {
      throw new BadRequestException(
        'This media has already been registered.',
      );
    }

    // Consume upload permission and save media
    // inside one atomic transaction.

    return this.prisma.$transaction(async (tx) => {
      const consumed =
        await tx.mediaUploadIntent.updateMany({
          where: {
            id: intent.id,
            usedAt: null,
            expiresAt: {
              gt: new Date(),
            },
          },
          data: {
            usedAt: new Date(),
          },
        });

      if (consumed.count !== 1) {
        throw new BadRequestException(
          'Upload permission has already been used.',
        );
      }

      const lastMedia =
        await tx.workMedia.findFirst({
          where: { workId },
          orderBy: [
            { sortOrder: 'desc' },
            { id: 'desc' },
          ],
          select: {
            sortOrder: true,
          },
        });

      return tx.workMedia.create({
        data: {
          workId,
          url: uploaded.url,
          publicId: uploaded.publicId,
          type: uploaded.type,
          sortOrder:
            (lastMedia?.sortOrder ?? -1) + 1,
        },
      });
    });
  }

  // ==========================================
  // UPLOAD AND CREATE MEDIA
  // ==========================================

  async uploadAndCreate(
    workId: number,
    file: UploadedMediaFile,
  ) {
    const work =
      await this.prisma.work.findUnique({
        where: {
          id: workId,
        },
        select: {
          id: true,
        },
      });

    if (!work) {
      throw new NotFoundException(
        'Work not found.',
      );
    }

    if (!file) {
      throw new BadRequestException(
        'No file was uploaded.',
      );
    }

    // Upload to Cloudinary.
    // UploadService handles image optimization.

    const uploaded =
      await this.uploadService.uploadMedia(file);

    try {
      const lastMedia =
        await this.prisma.workMedia.findFirst({
          where: {
            workId,
          },
          orderBy: [
            { sortOrder: 'desc' },
            { id: 'desc' },
          ],
          select: {
            sortOrder: true,
          },
        });

      return await this.prisma.workMedia.create({
        data: {
          workId,
          url: uploaded.url,
          publicId: uploaded.publicId,
          type: uploaded.type,
          sortOrder:
            (lastMedia?.sortOrder ?? -1) + 1,
        },
      });
    } catch (databaseError) {
      console.error(
        'WorkMedia database save failed:',
        databaseError,
      );

      // Clean up the uploaded asset only
      // when no database reference remains.

      await this.uploadService.deleteMediaIfUnused(
        uploaded.publicId,
        uploaded.type,
      );

      throw new InternalServerErrorException(
        'Media could not be saved.',
      );
    }
  }

  // ==========================================
  // CREATE MEDIA
  // ==========================================

  create(createWorkMediaDto: CreateWorkMediaDto) {
    return this.prisma.workMedia.create({
      data: createWorkMediaDto,
    });
  }

  // ==========================================
  // GET ALL MEDIA
  // ==========================================

  findAll() {
    return this.prisma.workMedia.findMany({
      orderBy: {
        sortOrder: 'asc',
      },
    });
  }

  // ==========================================
  // GET MEDIA BY WORK
  // ==========================================

  findByWork(workId: number) {
    return this.prisma.workMedia.findMany({
      where: {
        workId,
      },
      orderBy: [
        { sortOrder: 'asc' },
        { id: 'asc' },
      ],
    });
  }
  // ==========================================
  // GET SINGLE MEDIA
  // ==========================================

  findOne(id: number) {
    return this.prisma.workMedia.findUnique({
      where: {
        id,
      },
    });
  }

  // ==========================================
  // UPDATE MEDIA
  // ==========================================

  update(
    id: number,
    updateWorkMediaDto: UpdateWorkMediaDto,
  ) {
    return this.prisma.workMedia.update({
      where: {
        id,
      },
      data: updateWorkMediaDto,
    });
  }
    // ==========================================
  // REORDER WORK MEDIA
  // ==========================================

  async reorder(workId: number, ids: number[]) {
    if (!Number.isInteger(workId) || workId <= 0) {
      throw new BadRequestException(
        'Invalid work ID.',
      );
    }

    if (
      !Array.isArray(ids) ||
      ids.length === 0 ||
      ids.some(
        (id) => !Number.isInteger(id) || id <= 0,
      )
    ) {
      throw new BadRequestException(
        'Invalid media IDs.',
      );
    }

    // Prevent duplicate IDs.

    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException(
        'Duplicate media IDs are not allowed.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const work = await tx.work.findUnique({
        where: { id: workId },
        select: { id: true },
      });

      if (!work) {
        throw new NotFoundException(
          'Work not found.',
        );
      }

      // Get all media belonging to this work.

      const existingMedia = await tx.workMedia.findMany({
        where: { workId },
        select: { id: true },
      });

      const existingIds = new Set(
        existingMedia.map((item) => item.id),
      );

      // Validate ownership and completeness.

      if (
        existingMedia.length !== ids.length ||
        ids.some((id) => !existingIds.has(id))
      ) {
        throw new BadRequestException(
          'Media list has changed. Please refresh and try again.',
        );
      }

      // Update media order.

      for (const [index, id] of ids.entries()) {
        await tx.workMedia.update({
          where: { id },
          data: {
            sortOrder: index,
          },
        });
      }

      // Return updated media list.

      return tx.workMedia.findMany({
        where: { workId },
        orderBy: [
          { sortOrder: 'asc' },
          { id: 'asc' },
        ],
      });
    });
  }

  // ==========================================
  // REMOVE MEDIA
  // ==========================================

  async remove(id: number) {
    // Find media and its parent work.

    const media =
      await this.prisma.workMedia.findUnique({
        where: {
          id,
        },
        include: {
          work: true,
        },
      });

    if (!media) {
      throw new NotFoundException(
        'Media not found.',
      );
    }

    // Check whether this image is also
    // used as the Work cover.

    const isCover =
      media.type === 'image' &&
      (
        media.work.imagePublicId ===
          media.publicId ||
        media.work.imageUrl === media.url
      );

    // Update database references first.

    const deletedMedia =
      await this.prisma.$transaction(
        async (tx) => {
          if (isCover) {
            const replacementCover =
              await tx.workMedia.findFirst({
                where: {
                  workId: media.workId,
                  id: {
                    not: media.id,
                  },
                  type: 'image',
                },
                orderBy: [
                  { sortOrder: 'asc' },
                  { id: 'asc' },
                ],
                select: {
                  url: true,
                  publicId: true,
                },
              });

            await tx.work.update({
              where: {
                id: media.workId,
              },
              data: {
                imageUrl:
                  replacementCover?.url ?? null,

                imagePublicId:
                  replacementCover?.publicId ?? null,
              },
            });
          }

          return tx.workMedia.delete({
            where: {
              id: media.id,
            },
          });
        },
      );

    // Delete the Cloudinary asset only
    // when no database reference remains.

    if (
      media.type === 'image' ||
      media.type === 'video'
    ) {
      await this.uploadService.deleteMediaIfUnused(
        media.publicId,
        media.type,
      );
    }

    return deletedMedia;
  }
}
