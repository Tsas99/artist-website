
import {
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';

export class UpdateAboutDto {
  @IsOptional()
  @IsString()
  artistStatement?: string;

  @IsOptional()
  @IsUrl({
    require_protocol: true,
    protocols: ['http', 'https'],
  })
  profileImageUrl?: string | null;

  @IsOptional()
  @IsString()
  profileImagePublicId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  photographer?: string | null;
}
