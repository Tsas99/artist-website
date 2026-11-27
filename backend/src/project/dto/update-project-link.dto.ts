
import { PartialType } from '@nestjs/mapped-types';
import { CreateProjectLinkDto } from './create-project-link.dto';

export class UpdateProjectLinkDto extends PartialType(
  CreateProjectLinkDto,
) {}
