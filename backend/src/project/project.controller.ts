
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

import { ProjectService } from './project.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ReorderProjectsDto } from './dto/reorder-projects.dto';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateProjectLinkDto } from './dto/create-project-link.dto';
import { UpdateProjectLinkDto } from './dto/update-project-link.dto';

@Controller('projects')
export class ProjectController {
  constructor(
    private readonly projectService: ProjectService,
  ) {}


  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateProjectDto) {
    return this.projectService.create(dto);
  }


  @Get()
  findPublished() {
    return this.projectService.findPublished();
  }


  @Get('admin')
  @UseGuards(JwtAuthGuard)
  findAll() {
    return this.projectService.findAll();
  }


  @Get('slug/:slug')
  findBySlug(
    @Param('slug') slug: string,
  ) {
    return this.projectService.findBySlug(slug);
  }


  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.projectService.findOne(id);
  }


  @Patch('reorder')
  @UseGuards(JwtAuthGuard)
  reorder(
    @Body() dto: ReorderProjectsDto,
  ) {
    return this.projectService.reorder(dto.ids);
  }


  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectService.update(id, dto);
  }


  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.projectService.remove(id);
  }

  // ADD PROJECT LINK

  @Post(':id/links')
  @UseGuards(JwtAuthGuard)
  addLink(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateProjectLinkDto,
  ) {
    return this.projectService.addLink(id, dto);
  }

  // UPDATE PROJECT LINK

  @Patch(':id/links/:linkId')
  @UseGuards(JwtAuthGuard)
  updateLink(
    @Param('id', ParseIntPipe) id: number,
    @Param('linkId', ParseIntPipe) linkId: number,
    @Body() dto: UpdateProjectLinkDto,
  ) {
    return this.projectService.updateLink(
      id,
      linkId,
      dto,
    );
  }

  // DELETE PROJECT LINK

  @Delete(':id/links/:linkId')
  @UseGuards(JwtAuthGuard)
  removeLink(
    @Param('id', ParseIntPipe) id: number,
    @Param('linkId', ParseIntPipe) linkId: number,
  ) {
    return this.projectService.removeLink(
      id,
      linkId,
    );
  }

}
