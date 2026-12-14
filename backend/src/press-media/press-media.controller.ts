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

import { PressMediaService } from './press-media.service';

import { CreatePressMediaDto } from './dto/create-press-media.dto';
import { UpdatePressMediaDto } from './dto/update-press-media.dto';
import { ReorderPressMediaDto } from './dto/reorder-press-media.dto';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('press-media')
export class PressMediaController {
  constructor(
    private readonly pressMediaService: PressMediaService,
  ) {}

  // CREATE
  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Body()
    createPressMediaDto: CreatePressMediaDto,
  ) {
    return this.pressMediaService.create(
      createPressMediaDto,
    );
  }

  // GET ALL
  @Get()
  findAll() {
    return this.pressMediaService.findAll();
  }

  // GET MEDIA BY PRESS
  @Get('press/:pressId')
  findByPress(
    @Param('pressId', ParseIntPipe)
    pressId: number,
  ) {
    return this.pressMediaService.findByPress(
      pressId,
    );
  }

  // GET ONE
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe)
    id: number,
  ) {
    return this.pressMediaService.findOne(
      id,
    );
  }

  // REORDER
  @Patch('press/:pressId/reorder')
  @UseGuards(JwtAuthGuard)
  reorder(
    @Param('pressId', ParseIntPipe)
    pressId: number,

    @Body()
    dto: ReorderPressMediaDto,
  ) {
    return this.pressMediaService.reorder(
      pressId,
      dto.ids,
    );
  }

  // UPDATE
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id', ParseIntPipe)
    id: number,

    @Body()
    updatePressMediaDto: UpdatePressMediaDto,
  ) {
    return this.pressMediaService.update(
      id,
      updatePressMediaDto,
    );
  }

  // DELETE
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(
    @Param('id', ParseIntPipe)
    id: number,
  ) {
    return this.pressMediaService.remove(
      id,
    );
  }
}