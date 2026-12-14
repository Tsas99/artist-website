import {
  IsArray,
  ArrayUnique,
  IsInt,
  Min,
} from 'class-validator';

export class ReorderPressMediaDto {
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  ids!: number[];
}