import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { UpdateAboutDto } from './dto/update-about.dto';

@Injectable()
export class AboutService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async findOne() {
    return this.prisma.about.findFirst({
      orderBy: {
        id: 'asc',
      },
    });
  }

  async update(updateAboutDto: UpdateAboutDto) {
    const about = await this.findOne();

    const { photographer, ...aboutData } =
      updateAboutDto;

    // CREATE ABOUT
    if (!about) {
      return this.prisma.about.create({
        data: {
          artistStatement:
            aboutData.artistStatement ?? '',

          profileImageUrl:
            aboutData.profileImageUrl ?? null,

          profileImagePublicId:
            aboutData.profileImagePublicId ?? null,

          photographer:
            photographer?.trim() || null,
        },
      });
    }

    // UPDATE ABOUT
    return this.prisma.about.update({
      where: {
        id: about.id,
      },

      data: {
        ...aboutData,

        ...(photographer !== undefined
          ? {
              photographer:
                photographer?.trim() || null,
            }
          : {}),
      },
    });
  }
}