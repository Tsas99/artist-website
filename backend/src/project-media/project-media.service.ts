import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UploadService } from '../upload/upload.service';

import { CreateProjectMediaDto } from './dto/create-project-media.dto';
import { UpdateProjectMediaDto } from './dto/update-project-media.dto';

@Injectable()
export class ProjectMediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {}

  // CREATE PROJECT MEDIA

  async create(dto: CreateProjectMediaDto) {
    const {
      projectId,
      publicId,
      type,
      sortOrder,
    } = dto;

    if (!publicId.startsWith('artist-website/')) {
      throw new BadRequestException(
        'Invalid media public ID.',
      );
    }

    const project =
      await this.prisma.project.findUnique({
        where: { id: projectId },
        select: { id: true },
      });

    if (!project) {
      throw new NotFoundException(
        'Project not found.',
      );
    }

    const intent =
      await this.prisma.mediaUploadIntent.findUnique({
        where: { publicId },
      });

    if (
      !intent ||
      intent.workId !== null ||
      intent.type !== type ||
      intent.usedAt === null
    ) {
      throw new BadRequestException(
        'Media upload has not been confirmed.',
      );
    }

    const existing =
      await this.prisma.projectMedia.findUnique({
        where: { publicId },
      });

    if (existing) {
      if (
        existing.projectId === projectId &&
        existing.type === type
      ) {
        return existing;
      }

      throw new ConflictException(
        'This media has already been registered.',
      );
    }

    const uploaded =
      await this.uploadService.verifyUploadedMedia(
        publicId,
        type,
      );

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const lastMedia =
            await tx.projectMedia.findFirst({
              where: { projectId },
              orderBy: [
                { sortOrder: 'desc' },
                { id: 'desc' },
              ],
              select: {
                sortOrder: true,
              },
            });

          return tx.projectMedia.create({
            data: {
              projectId,
              url: uploaded.url,
              publicId: uploaded.publicId,
              type: uploaded.type,
              sortOrder:
                sortOrder ??
                (lastMedia?.sortOrder ?? -1) + 1,
            },
          });
        },
      );
    } catch (error) {
      if (
        error instanceof
        Prisma.PrismaClientKnownRequestError
      ) {
        if (error.code === 'P2002') {
          throw new ConflictException(
            'This media has already been registered.',
          );
        }

        if (error.code === 'P2003') {
          throw new NotFoundException(
            'Project not found.',
          );
        }
      }

      throw error;
    }
  }

  // GET ALL MEDIA

  findAll() {
    return this.prisma.projectMedia.findMany({
      orderBy: [
        { sortOrder: 'asc' },
        { id: 'asc' },
      ],
    });
  }

  // GET MEDIA BY PROJECT

  findByProject(projectId: number) {
    return this.prisma.projectMedia.findMany({
      where: { projectId },
      orderBy: [
        { sortOrder: 'asc' },
        { id: 'asc' },
      ],
    });
  }

  // GET MEDIA BY ID

  async findOne(id: number) {
    const media =
      await this.prisma.projectMedia.findUnique({
        where: { id },
      });

    if (!media) {
      throw new NotFoundException(
        'Project media not found.',
      );
    }

    return media;
  }

  // UPDATE SINGLE MEDIA ORDER

  async update(
    id: number,
    dto: UpdateProjectMediaDto,
  ) {
    await this.findOne(id);

    return this.prisma.projectMedia.update({
      where: { id },
      data: {
        sortOrder: dto.sortOrder,
      },
    });
  }

  // REORDER PROJECT MEDIA
  // Save the exact order selected in Admin.

  async reorder(
    projectId: number,
    ids: number[],
  ) {
    if (
      !Number.isInteger(projectId) ||
      projectId < 1
    ) {
      throw new BadRequestException(
        'Invalid project ID.',
      );
    }

    if (
      !Array.isArray(ids) ||
      ids.some(
        (id) =>
          !Number.isInteger(id) || id < 1,
      ) ||
      new Set(ids).size !== ids.length
    ) {
      throw new BadRequestException(
        'Invalid media order.',
      );
    }

    return this.prisma.$transaction(
      async (tx) => {
        const project =
          await tx.project.findUnique({
            where: {
              id: projectId,
            },
            select: {
              id: true,
            },
          });

        if (!project) {
          throw new NotFoundException(
            'Project not found.',
          );
        }

        const existingMedia =
          await tx.projectMedia.findMany({
            where: {
              projectId,
            },
            select: {
              id: true,
            },
          });

        const existingIds = new Set(
          existingMedia.map(
            (item) => item.id,
          ),
        );

        // The request must contain every media
        // item belonging to this project.

        if (
          existingMedia.length !== ids.length ||
          ids.some(
            (id) => !existingIds.has(id),
          )
        ) {
          throw new BadRequestException(
            'Media order must contain all media belonging to this project.',
          );
        }

        // Update sortOrder according to
        // the selected drag-and-drop order.

        for (
          let index = 0;
          index < ids.length;
          index++
        ) {
          await tx.projectMedia.update({
            where: {
              id: ids[index],
            },
            data: {
              sortOrder: index,
            },
          });
        }

        // Return media in the newly saved order.

        return tx.projectMedia.findMany({
          where: {
            projectId,
          },
          orderBy: [
            { sortOrder: 'asc' },
            { id: 'asc' },
          ],
        });
      },
    );
  }

  // DELETE MEDIA

  async remove(id: number) {
    return this.prisma.$transaction(
      async (tx) => {
        const media =
          await tx.projectMedia.findUnique({
            where: { id },
            include: {
              project: true,
            },
          });

        if (!media) {
          throw new NotFoundException(
            'Project media not found.',
          );
        }

        const isCover =
          media.type === 'image' &&
          (
            media.project.coverPublicId ===
              media.publicId ||
            media.project.coverUrl === media.url
          );

        if (isCover) {
          const replacement =
            await tx.projectMedia.findFirst({
              where: {
                projectId: media.projectId,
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

          await tx.project.update({
            where: {
              id: media.projectId,
            },
            data: {
              coverUrl:
                replacement?.url ?? null,
              coverPublicId:
                replacement?.publicId ?? null,
            },
          });
        }

        return tx.projectMedia.delete({
          where: { id },
        });
      },
    );
  }
}