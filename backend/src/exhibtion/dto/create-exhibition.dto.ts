
import {
  IsBoolean,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  IsArray,
  ArrayUnique,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateExhibitionDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsString()
  @MinLength(1)
  slug!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  exhibitionType?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  mediums?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(300)
  curator?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  supportedBy?: string;

  @IsOptional()
  @IsString()
  curatorialText?: string;

  @IsOptional()
  @IsString()
  linkTitle?: string;

  @IsOptional()
  @IsUrl({
    require_protocol: true,
    protocols: ['http', 'https'],
  })
  link?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsNumber()
  @Min(0)
  @Max(100)
  bannerPositionX?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsNumber()
  @Min(0)
  @Max(100)
  bannerPositionY?: number;

  @IsOptional()
  @IsString()
  venue?: string;

   @IsOptional()
  @IsUrl({
    require_protocol: true,
    protocols: ['http', 'https'],
  })
  @MaxLength(2048)
  venueUrl?: string | null;


  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  photographer?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  soundBy?: string | null;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
