
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

import {
  UploadService,
  type UploadedMediaFile,
} from '../upload/upload.service';

import { CreateExhibitionDto } from './dto/create-exhibition.dto';
import { UpdateExhibitionDto } from './dto/update-exhibtion.dto';

@Injectable()
export class ExhibitionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {}

  // ==========================================
  // CREATE EXHIBITION
  // ==========================================

  async create(dto: CreateExhibitionDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const last = await tx.exhibition.findFirst({
          orderBy: {
            sortOrder: 'desc',
          },
          select: {
            sortOrder: true,
          },
        });

        const exhibition = await tx.exhibition.create({
          data: {
            name: dto.name,
            slug: dto.slug,
            exhibitionType: dto.exhibitionType?.trim() || null,
            mediums: dto.mediums ?? [],
            curator: dto.curator,
            photographer: dto.photographer,
            soundBy: dto.soundBy?.trim() || null,
            supportedBy: dto.supportedBy,
            curatorialText: dto.curatorialText,
            linkTitle: dto.linkTitle,
            link: dto.link || null,

            bannerPositionX: dto.bannerPositionX ?? 50,
            bannerPositionY: dto.bannerPositionY ?? 50,

            venue: dto.venue,
            venueUrl: dto.venueUrl ?? null,
            location: dto.location,

            startDate: dto.startDate
              ? new Date(dto.startDate)
              : null,

            endDate: dto.endDate
              ? new Date(dto.endDate)
              : null,

            isPublished: dto.isPublished ?? false,

            sortOrder:
              (last?.sortOrder ?? -1) + 1,
          },
        });

        return tx.exhibition.findUnique({
          where: {
            id: exhibition.id,
          },
          include: {
            media: {
              orderBy: {
                sortOrder: 'asc',
              },
            },
          },
        });
      });
    } catch (error) {
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An exhibition with this slug already exists.',
        );
      }

      throw error;
    }
  }

  // ==========================================
  // GET ALL EXHIBITIONS
  // ==========================================

  findAll() {
    return this.prisma.exhibition.findMany({
      orderBy: [
        { sortOrder: 'asc' },
        { createdAt: 'desc' },
      ],
      include: {
        media: {
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
    });
  }

  // ==========================================
  // GET EXHIBITION BY ID
  // ==========================================

  async findOne(id: number) {
    const exhibition =
      await this.prisma.exhibition.findUnique({
        where: {
          id,
        },
        include: {
          media: {
            orderBy: {
              sortOrder: 'asc',
            },
          },
        },
      });

    if (!exhibition) {
      throw new NotFoundException(
        'Exhibition not found.',
      );
    }

    return exhibition;
  }

  // ==========================================
  // GET EXHIBITION BY SLUG
  // ==========================================

  async findBySlug(slug: string) {
    const exhibition =
      await this.prisma.exhibition.findUnique({
        where: {
          slug,
        },
        include: {
          media: {
            orderBy: {
              sortOrder: 'asc',
            },
          },
        },
      });

    if (!exhibition) {
      throw new NotFoundException(
        'Exhibition not found.',
      );
    }

    return exhibition;
  }

  // ==========================================
  // UPDATE EXHIBITION
  // ==========================================

async update(
  id: number,
  dto: UpdateExhibitionDto,
) {
  try {
    return await this.prisma.exhibition.update({
      where: {
        id,
      },

      data: {
        ...(dto.name !== undefined && {
          name: dto.name,
        }),

        ...(dto.slug !== undefined && {
          slug: dto.slug,
        }),

      ...(dto.exhibitionType !== undefined && {
       exhibitionType: dto.exhibitionType?.trim() || null,
       }),

       ...(dto.mediums !== undefined && {
       mediums: dto.mediums ?? [],
      }),

        ...(dto.curator !== undefined && {
          curator: dto.curator,
        }),

        ...(dto.photographer !== undefined && {
          photographer: dto.photographer,
        }),
        ...(dto.soundBy !== undefined && {
           soundBy: dto.soundBy?.trim() || null,
        }),

        ...(dto.supportedBy !== undefined && {
          supportedBy: dto.supportedBy,
        }),

        ...(dto.curatorialText !== undefined && {
          curatorialText: dto.curatorialText,
        }),

        ...(dto.linkTitle !== undefined && {
          linkTitle: dto.linkTitle,
        }),

        ...(dto.link !== undefined && {
          link: dto.link || null,
        }),

        // ==================================
        // BANNER POSITION
        // ==================================

        ...(dto.bannerPositionX !== undefined && {
          bannerPositionX: dto.bannerPositionX,
        }),

        ...(dto.bannerPositionY !== undefined && {
          bannerPositionY: dto.bannerPositionY,
        }),

        // ==================================
        // EXHIBITION INFORMATION
        // ==================================

        ...(dto.venue !== undefined && {
          venue: dto.venue,
        }),
        ...(dto.venueUrl !== undefined && {
          venueUrl: dto.venueUrl,
        }),

        ...(dto.location !== undefined && {
          location: dto.location,
        }),

        ...(dto.startDate !== undefined && {
          startDate: dto.startDate
            ? new Date(dto.startDate)
            : null,
        }),

        ...(dto.endDate !== undefined && {
          endDate: dto.endDate
            ? new Date(dto.endDate)
            : null,
        }),

        ...(dto.isPublished !== undefined && {
          isPublished: dto.isPublished,
        }),
      },

      include: {
        media: {
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
    });
  } catch (error) {
    if (
      error instanceof
      Prisma.PrismaClientKnownRequestError
    ) {
      if (error.code === 'P2002') {
        throw new ConflictException(
          'An exhibition with this slug already exists.',
        );
      }

      if (error.code === 'P2025') {
        throw new NotFoundException(
          'Exhibition not found.',
        );
      }
    }

    throw error;
  }
}


  // ==========================================
  // REORDER EXHIBITIONS
  // ==========================================

  async reorder(ids: number[]) {
    const exhibitions =
      await this.prisma.exhibition.findMany({
        where: {
          id: {
            in: ids,
          },
        },
        select: {
          id: true,
        },
      });

    if (exhibitions.length !== ids.length) {
      throw new NotFoundException(
        'One or more exhibitions were not found.',
      );
    }

    await this.prisma.$transaction(
      ids.map((id, index) =>
        this.prisma.exhibition.update({
          where: {
            id,
          },
          data: {
            sortOrder: index,
          },
        }),
      ),
    );

    return this.findAll();
  }

  // ==========================================
  // UPLOAD EXHIBITION COVER / POSTER
  // ==========================================

  async uploadCover(
    id: number,
    file?: UploadedMediaFile,
  ) {
    const exhibition =
      await this.prisma.exhibition.findUnique({
        where: {
          id,
        },
        select: {
          id: true,
          coverPublicId: true,
        },
      });

    if (!exhibition) {
      throw new NotFoundException(
        'Exhibition not found.',
      );
    }

    if (!file) {
      throw new BadRequestException(
        'No poster image was uploaded.',
      );
    }

    const allowedImages = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedImages.includes(file.mimetype)) {
      throw new BadRequestException(
        'Poster must be JPG, PNG or WebP.',
      );
    }

    // Upload the new poster.

    const uploaded =
      await this.uploadService.uploadMedia(file);

    // Save the new poster reference.

    try {
      await this.prisma.exhibition.update({
        where: {
          id,
        },
        data: {
          coverUrl: uploaded.url,
          coverPublicId: uploaded.publicId,
        },
      });
    } catch (error) {
      // Clean up the new upload if saving failed.

      await this.uploadService.deleteMediaIfUnused(
        uploaded.publicId,
        'image',
      );

      throw error;
    }

    // Clean up the previous poster only if unused.

    const oldPublicId =
      exhibition.coverPublicId;

    if (
      oldPublicId &&
      oldPublicId !== uploaded.publicId
    ) {
      await this.uploadService.deleteMediaIfUnused(
        oldPublicId,
        'image',
      );
    }

    return this.findOne(id);
  }

  // ==========================================
  // REMOVE EXHIBITION COVER / POSTER
  // ==========================================

  async removeCover(id: number) {
    const exhibition =
      await this.findOne(id);

    const oldPublicId =
      exhibition.coverPublicId;

    // Clear database references first.

    await this.prisma.exhibition.update({
      where: {
        id,
      },
      data: {
        coverUrl: null,
        coverPublicId: null,
      },
    });

    // Delete the asset only if unused.

    if (oldPublicId) {
      await this.uploadService.deleteMediaIfUnused(
        oldPublicId,
        'image',
      );
    }

    return this.findOne(id);
  }

  // ==========================================
  // UPLOAD EXHIBITION BANNER
  // Supports both images and videos.
  // ==========================================

  async uploadBanner(
    id: number,
    file?: UploadedMediaFile,
  ) {
    const exhibition =
      await this.prisma.exhibition.findUnique({
        where: {
          id,
        },
        select: {
          id: true,
          bannerPublicId: true,
          bannerType: true,
        },
      });

    if (!exhibition) {
      throw new NotFoundException(
        'Exhibition not found.',
      );
    }

    if (!file) {
      throw new BadRequestException(
        'No banner media was uploaded.',
      );
    }

    const allowedImages = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    const allowedVideos = [
      'video/mp4',
      'video/webm',
      'video/quicktime',
    ];

    const isImage =
      allowedImages.includes(file.mimetype);

    const isVideo =
      allowedVideos.includes(file.mimetype);

    if (!isImage && !isVideo) {
      throw new BadRequestException(
        'Banner must be JPG, PNG, WebP, MP4, WebM or MOV.',
      );
    }

    // Upload the new banner.

    const uploaded =
      await this.uploadService.uploadMedia(file);

    const bannerType = uploaded.type;

    // Save the new banner reference.

    try {
      await this.prisma.exhibition.update({
        where: {
          id,
        },

        data: {
          bannerUrl: uploaded.url,
          bannerPublicId: uploaded.publicId,
          bannerType,
        },
      });
    } catch (error) {
      // Clean up the new upload if saving failed.

      await this.uploadService.deleteMediaIfUnused(
        uploaded.publicId,
        bannerType,
      );

      throw error;
    }

    // Clean up the previous banner only if unused.

    const oldPublicId =
      exhibition.bannerPublicId;

    const oldType =
      exhibition.bannerType;

    if (
      oldPublicId &&
      (
        oldPublicId !== uploaded.publicId ||
        oldType !== bannerType
      ) &&
      (
        oldType === 'image' ||
        oldType === 'video'
      )
    ) {
      await this.uploadService.deleteMediaIfUnused(
        oldPublicId,
        oldType,
      );
    }

    return this.findOne(id);
  }


// ==========================================
// REMOVE EXHIBITION BANNER
// ==========================================

async removeBanner(id: number) {
  const exhibition =
    await this.findOne(id);

  const oldPublicId =
    exhibition.bannerPublicId;

  const oldType =
    exhibition.bannerType;

  // Clear all banner database references
  // and reset banner position.

  await this.prisma.exhibition.update({
    where: {
      id,
    },

    data: {
      bannerUrl: null,
      bannerPublicId: null,
      bannerType: null,

      // Reset position to center
      bannerPositionX: 50,
      bannerPositionY: 50,
    },
  });

  // Delete the banner only if unused.

  if (
    oldPublicId &&
    (
      oldType === 'image' ||
      oldType === 'video'
    )
  ) {
    await this.uploadService.deleteMediaIfUnused(
      oldPublicId,
      oldType,
    );
  }

  return this.findOne(id);
}


  // ==========================================
  // REMOVE EXHIBITION
  // Poster + Banner + Gallery
  // ==========================================

  async remove(id: number) {
    const exhibition =
      await this.prisma.exhibition.findUnique({
        where: {
          id,
        },
        include: {
          media: true,
        },
      });

    if (!exhibition) {
      throw new NotFoundException(
        'Exhibition not found.',
      );
    }

    // Collect unique Cloudinary assets.
    // Use resource type and publicId together.

    const cloudinaryMedia = new Map<
      string,
      {
        publicId: string;
        type: 'image' | 'video';
      }
    >();

    function addMedia(
      publicId: string | null | undefined,
      type: 'image' | 'video',
    ) {
      if (!publicId) {
        return;
      }

      cloudinaryMedia.set(
        `${type}:${publicId}`,
        {
          publicId,
          type,
        },
      );
    }

    // Collect poster.

    addMedia(
      exhibition.coverPublicId,
      'image',
    );

    // Collect banner.

    if (
      exhibition.bannerPublicId &&
      (
        exhibition.bannerType === 'image' ||
        exhibition.bannerType === 'video'
      )
    ) {
      addMedia(
        exhibition.bannerPublicId,
        exhibition.bannerType,
      );
    }

    // Collect gallery images and videos.

    for (const media of exhibition.media) {
      if (
        media.type !== 'image' &&
        media.type !== 'video'
      ) {
        continue;
      }

      addMedia(
        media.publicId,
        media.type,
      );
    }

    // Delete database records first.
    // Keep database operations atomic.

    const deletedExhibition =
      await this.prisma.$transaction(
        async (tx) => {
          await tx.exhibitionMedia.deleteMany({
            where: {
              exhibitionId: id,
            },
          });

          return tx.exhibition.delete({
            where: {
              id,
            },
          });
        },
      );

    // Clean up unused Cloudinary assets.

    for (
      const { publicId, type }
      of cloudinaryMedia.values()
    ) {
      await this.uploadService.deleteMediaIfUnused(
        publicId,
        type,
      );
    }

    return deletedExhibition;
  }
}
