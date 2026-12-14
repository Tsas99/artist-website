
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { UploadService } from '../upload/upload.service';
import { CreatePressMediaDto } from './dto/create-press-media.dto';
import { UpdatePressMediaDto } from './dto/update-press-media.dto';

@Injectable()
export class PressMediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {}

  // CREATE PRESS MEDIA
  async create(
    createPressMediaDto: CreatePressMediaDto,
  ) {
    const press =
      await this.prisma.press.findUnique({
        where: {
          id: createPressMediaDto.pressId,
        },
      });

    if (!press) {
      throw new NotFoundException(
        'Press entry not found.',
      );
    }

    return this.prisma.pressMedia.create({
      data: {
        url: createPressMediaDto.url,
        publicId:
          createPressMediaDto.publicId,
        pressId:
          createPressMediaDto.pressId,
        sortOrder:
          createPressMediaDto.sortOrder ?? 0,
      },
    });
  }

  // GET ALL PRESS MEDIA
  async findAll() {
    return this.prisma.pressMedia.findMany({
      orderBy: [
        { pressId: 'asc' },
        { sortOrder: 'asc' },
        { id: 'asc' },
      ],
    });
  }

  // GET MEDIA BY PRESS
  async findByPress(pressId: number) {
    return this.prisma.pressMedia.findMany({
      where: {
        pressId,
      },
      orderBy: [
        { sortOrder: 'asc' },
        { id: 'asc' },
      ],
    });
  }

  // GET SINGLE MEDIA
  async findOne(id: number) {
    const media =
      await this.prisma.pressMedia.findUnique({
        where: {
          id,
        },
      });

    if (!media) {
      throw new NotFoundException(
        'Press media not found.',
      );
    }

    return media;
  }

  // UPDATE PRESS MEDIA
  async update(
    id: number,
    updatePressMediaDto: UpdatePressMediaDto,
  ) {
    await this.findOne(id);

    if (
      updatePressMediaDto.pressId !== undefined
    ) {
      const press =
        await this.prisma.press.findUnique({
          where: {
            id: updatePressMediaDto.pressId,
          },
        });

      if (!press) {
        throw new NotFoundException(
          'Press entry not found.',
        );
      }
    }

    return this.prisma.pressMedia.update({
      where: {
        id,
      },
      data: updatePressMediaDto,
    });
  }
   // REORDER PRESS MEDIA
async reorder(
  pressId: number,
  ids: number[],
) {
  if (
    !Number.isInteger(pressId) ||
    pressId <= 0
  ) {
    throw new BadRequestException(
      'Invalid press ID.',
    );
  }

  if (
    !Array.isArray(ids) ||
    ids.some(
      (id) =>
        !Number.isInteger(id) || id <= 0,
    ) ||
    new Set(ids).size !== ids.length
  ) {
    throw new BadRequestException(
      'Invalid media order.',
    );
  }

  return this.prisma.$transaction(
    async (tx) => {
      const press = await tx.press.findUnique({
        where: {
          id: pressId,
        },
        select: {
          id: true,
        },
      });

      if (!press) {
        throw new NotFoundException(
          'Press entry not found.',
        );
      }

      const existingMedia =
        await tx.pressMedia.findMany({
          where: {
            pressId,
          },
          select: {
            id: true,
          },
        });

      const existingIds = new Set(
        existingMedia.map(
          (media) => media.id,
        ),
      );

      if (
        existingMedia.length !== ids.length ||
        ids.some(
          (id) => !existingIds.has(id),
        )
      ) {
        throw new BadRequestException(
          'Media list has changed. Please refresh and try again.',
        );
      }

      for (
        let index = 0;
        index < ids.length;
        index++
      ) {
        await tx.pressMedia.update({
          where: {
            id: ids[index],
          },
          data: {
            sortOrder: index,
          },
        });
      }

      return tx.pressMedia.findMany({
        where: {
          pressId,
        },
        orderBy: [
          { sortOrder: 'asc' },
          { id: 'asc' },
        ],
      });
    },
  );
}
  // REMOVE PRESS MEDIA
  // Protect shared Cloudinary references.
  async remove(id: number) {
    const media = await this.findOne(id);

    // Delete database record first.
    const deletedMedia =
      await this.prisma.pressMedia.delete({
        where: {
          id,
        },
      });

    // Delete Cloudinary image only if unused.
    if (media.publicId) {
      await this.uploadService.deleteMediaIfUnused(
        media.publicId,
        'image',
      );
    }

    return deletedMedia;
  }
}
