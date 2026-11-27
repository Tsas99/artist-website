
import {
  IsArray,
  IsInt,
  ArrayUnique,
  Min,
} from 'class-validator';

export class ReorderProjectsDto {
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  ids!: number[];
}
