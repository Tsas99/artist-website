
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { CreateProjectLinkDto } from './dto/create-project-link.dto';
import { UpdateProjectLinkDto } from './dto/update-project-link.dto';


@Injectable()
export class ProjectService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  private readonly projectInclude = {
  media: {
    orderBy: [
      { sortOrder: 'asc' as const },
      { id: 'asc' as const },
    ],
  },
  links: {
    orderBy: [
      { sortOrder: 'asc' as const },
      { id: 'asc' as const },
    ],
  },
};



  async create(createProjectDto: CreateProjectDto) {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const lastProject =
            await tx.project.findFirst({
              orderBy: {
                sortOrder: 'desc',
              },
              select: {
                sortOrder: true,
              },
            });

          return tx.project.create({
            data: {
              ...createProjectDto,
              sortOrder:
                (lastProject?.sortOrder ?? -1) + 1,
            },
            include: this.projectInclude,
          });
        },
      );
    } catch (error) {
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A project with this slug already exists.',
        );
      }

      throw error;
    }
  }

  // ADMIN — ALL PROJECTS

  findAll() {
    return this.prisma.project.findMany({
      orderBy: [
        {
          sortOrder: 'asc',
        },
        {
          createdAt: 'desc',
        },
      ],
      include: this.projectInclude,
    });
  }

  // PUBLIC — PUBLISHED PROJECTS

  findPublished() {
    return this.prisma.project.findMany({
      where: {
        isPublished: true,
      },
      orderBy: [
        {
          sortOrder: 'asc',
        },
        {
          createdAt: 'desc',
        },
      ],
      include: this.projectInclude,
    });
  }

  // FIND PROJECT BY ID

  async findOne(id: number) {
    const project =
      await this.prisma.project.findUnique({
        where: {
          id,
        },
        include: this.projectInclude,
      });

    if (!project) {
      throw new NotFoundException(
        'Project not found.',
      );
    }

    return project;
  }

  // PUBLIC — FIND PROJECT BY SLUG

  async findBySlug(slug: string) {
    const project =
      await this.prisma.project.findFirst({
        where: {
          slug,
          isPublished: true,
        },
        include: this.projectInclude,
      });

    if (!project) {
      throw new NotFoundException(
        'Project not found.',
      );
    }

    return project;
  }

  // UPDATE PROJECT

  async update(
    id: number,
    updateProjectDto: UpdateProjectDto,
  ) {
    try {
      return await this.prisma.project.update({
        where: {
          id,
        },
        data: updateProjectDto,
        include: this.projectInclude,
      });
    } catch (error) {
      if (
        error instanceof
        Prisma.PrismaClientKnownRequestError
      ) {
        if (error.code === 'P2002') {
          throw new ConflictException(
            'A project with this slug already exists.',
          );
        }

        if (error.code === 'P2025') {
          throw new NotFoundException(
            'Project not found.',
          );
        }
      }

      throw error;
    }
  }

  // REORDER PROJECTS

  async reorder(ids: number[]) {
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException(
        'Duplicate project IDs are not allowed.',
      );
    }

    const projects =
      await this.prisma.project.findMany({
        select: {
          id: true,
        },
      });

    const projectIds = new Set(
      projects.map((project) => project.id),
    );

    if (ids.some((id) => !projectIds.has(id))) {
      throw new NotFoundException(
        'One or more projects were not found.',
      );
    }

    if (ids.length !== projects.length) {
      throw new BadRequestException(
        'All project IDs must be provided.',
      );
    }

    await this.prisma.$transaction(
      ids.map((id, index) =>
        this.prisma.project.update({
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

  // DELETE PROJECT

  async remove(id: number) {
    try {
      return await this.prisma.project.delete({
        where: {
          id,
        },
      });
    } catch (error) {
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          'Project not found.',
        );
      }

      throw error;
    }
  }


  // ADD PROJECT LINK

  async addLink(
    projectId: number,
    dto: CreateProjectLinkDto,
  ) {
    await this.findOne(projectId);

    const lastLink =
      await this.prisma.projectLink.findFirst({
        where: { projectId },
        orderBy: { sortOrder: 'desc' },
        select: { sortOrder: true },
      });

    return this.prisma.projectLink.create({
      data: {
        projectId,
        label: dto.label,
        url: dto.url,
        sortOrder:
          dto.sortOrder ??
          (lastLink?.sortOrder ?? -1) + 1,
      },
    });
  }

  // UPDATE PROJECT LINK

  async updateLink(
    projectId: number,
    linkId: number,
    dto: UpdateProjectLinkDto,
  ) {
    const link =
      await this.prisma.projectLink.findFirst({
        where: {
          id: linkId,
          projectId,
        },
      });

    if (!link) {
      throw new NotFoundException(
        'Project link not found.',
      );
    }

    return this.prisma.projectLink.update({
      where: { id: linkId },
      data: dto,
    });
  }

  // DELETE PROJECT LINK

  async removeLink(
    projectId: number,
    linkId: number,
  ) {
    const link =
      await this.prisma.projectLink.findFirst({
        where: {
          id: linkId,
          projectId,
        },
      });

    if (!link) {
      throw new NotFoundException(
        'Project link not found.',
      );
    }

    return this.prisma.projectLink.delete({
      where: { id: linkId },
    });
  }

}
