import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { ProjectMediaService } from './project-media.service';

import { CreateProjectMediaDto } from './dto/create-project-media.dto';
import { UpdateProjectMediaDto } from './dto/update-project-media.dto';
import { ReorderProjectMediaDto } from './dto/reorder-project-media.dto';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('project-media')
@UseGuards(JwtAuthGuard)
export class ProjectMediaController {
  constructor(
    private readonly projectMediaService: ProjectMediaService,
  ) {}

  @Post()
  create(
    @Body() dto: CreateProjectMediaDto,
  ) {
    return this.projectMediaService.create(dto);
  }

  @Get()
  findAll() {
    return this.projectMediaService.findAll();
  }

  @Get('project/:projectId')
  findByProject(
    @Param('projectId', ParseIntPipe)
    projectId: number,
  ) {
    return this.projectMediaService.findByProject(
      projectId,
    );
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe)
    id: number,
  ) {
    return this.projectMediaService.findOne(id);
  }

  // REORDER PROJECT MEDIA

  @Patch('project/:projectId/reorder')
  reorder(
    @Param('projectId', ParseIntPipe)
    projectId: number,

    @Body()
    dto: ReorderProjectMediaDto,
  ) {
    return this.projectMediaService.reorder(
      projectId,
      dto.ids,
    );
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe)
    id: number,

    @Body()
    dto: UpdateProjectMediaDto,
  ) {
    return this.projectMediaService.update(
      id,
      dto,
    );
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe)
    id: number,
  ) {
    return this.projectMediaService.remove(id);
  }
}