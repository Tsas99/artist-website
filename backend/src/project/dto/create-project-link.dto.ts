
import {
  IsString,
  IsNotEmpty,
  IsUrl,
  IsOptional,
  IsInt,
  Min,
} from 'class-validator';

export class CreateProjectLinkDto {
  @IsString()
  @IsNotEmpty()
  label!: string;

  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
  })
  url!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
