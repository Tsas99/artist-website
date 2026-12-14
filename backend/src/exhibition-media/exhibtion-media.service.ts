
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

@Injectable()
export class ExhibitionMediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {}

  // ==========================================
  // UPLOAD AND CREATE GALLERY MEDIA
  // ==========================================

  async uploadAndCreate(
    exhibitionId: number,
    file?: UploadedMediaFile,
  ) {
    const exhibition =
      await this.prisma.exhibition.findUnique({
        where: {
          id: exhibitionId,
        },
        select: {
          id: true,
        },
      });

    if (!exhibition) {
      throw new NotFoundException(
        'Exhibition not found.',
      );
    }

    if (!file) {
      throw new BadRequestException(
        'No file was uploaded.',
      );
    }

    // Upload to Cloudinary.

    const uploaded =
      await this.uploadService.uploadMedia(file);

    // Save media to PostgreSQL.

    try {
      const lastMedia =
        await this.prisma.exhibitionMedia.findFirst({
          where: {
            exhibitionId,
          },
          orderBy: [
            { sortOrder: 'desc' },
            { id: 'desc' },
          ],
          select: {
            sortOrder: true,
          },
        });

      return await this.prisma.exhibitionMedia.create({
        data: {
          exhibitionId,
          url: uploaded.url,
          publicId: uploaded.publicId,
          type: uploaded.type,
          sortOrder:
            (lastMedia?.sortOrder ?? -1) + 1,
        },
      });
    } catch (databaseError) {
      console.error(
        'ExhibitionMedia database save failed:',
        databaseError,
      );

      // Clean up the uploaded asset only
      // when no database reference remains.

      await this.uploadService.deleteMediaIfUnused(
        uploaded.publicId,
        uploaded.type,
      );

      throw new InternalServerErrorException(
        'Exhibition media could not be saved.',
      );
    }
  }

  // ==========================================
  // GET ALL GALLERY MEDIA
  // ==========================================

  findAll() {
    return this.prisma.exhibitionMedia.findMany({
      orderBy: [
        { sortOrder: 'asc' },
        { id: 'asc' },
      ],
    });
  }

  // ==========================================
  // GET MEDIA BY EXHIBITION
  // ==========================================

  findByExhibition(exhibitionId: number) {
    return this.prisma.exhibitionMedia.findMany({
      where: {
        exhibitionId,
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

  async findOne(id: number) {
    const media =
      await this.prisma.exhibitionMedia.findUnique({
        where: {
          id,
        },
      });

    if (!media) {
      throw new NotFoundException(
        'Exhibition media not found.',
      );
    }

    return media;
  }

  // ==========================================
  // UPDATE GALLERY SORT ORDER
  // ==========================================

  async updateSortOrder(
    id: number,
    sortOrder: number,
  ) {
    return this.prisma.exhibitionMedia.update({
      where: {
        id,
      },
      data: {
        sortOrder,
      },
    });
  }

  // ==========================================
  // REMOVE GALLERY MEDIA
  // ==========================================

  async remove(id: number) {
    const media =
      await this.prisma.exhibitionMedia.findUnique({
        where: {
          id,
        },
        include: {
          exhibition: true,
        },
      });

    if (!media) {
      throw new NotFoundException(
        'Exhibition media not found.',
      );
    }

    // Check whether this gallery image is
    // also used as the exhibition poster.

    const isCover =
      media.type === 'image' &&
      (
        media.exhibition.coverPublicId ===
          media.publicId ||
        media.exhibition.coverUrl === media.url
      );

    // Update database references first.

    const deletedMedia =
      await this.prisma.$transaction(async (tx) => {
        if (isCover) {
          const replacementCover =
            await tx.exhibitionMedia.findFirst({
              where: {
                exhibitionId: media.exhibitionId,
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

          await tx.exhibition.update({
            where: {
              id: media.exhibitionId,
            },
            data: {
              coverUrl:
                replacementCover?.url ?? null,

              coverPublicId:
                replacementCover?.publicId ?? null,
            },
          });
        }

        return tx.exhibitionMedia.delete({
          where: {
            id,
          },
        });
      });

    // Delete the Cloudinary asset only
    // when no database reference remains.

    if (
      media.publicId &&
      (
        media.type === 'image' ||
        media.type === 'video'
      )
    ) {
      await this.uploadService.deleteMediaIfUnused(
        media.publicId,
        media.type,
      );
    }

    return deletedMedia;
  }
}
