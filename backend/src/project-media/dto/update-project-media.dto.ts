
import {
  IsInt,
  Min,
} from 'class-validator';

export class UpdateProjectMediaDto {
  @IsInt()
  @Min(0)
  sortOrder!: number;
}
