
import {
  IsString,
  IsNotEmpty,
  IsInt,
  IsOptional,
  IsIn,
  Min,
} from 'class-validator';

export class CreateProjectMediaDto {
  @IsInt()
  @Min(1)
  projectId!: number;

  @IsString()
  @IsNotEmpty()
  publicId!: string;

  @IsIn(['image', 'video'])
  type!: 'image' | 'video';

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}