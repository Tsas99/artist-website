
import {
    IsInt,
    IsOptional,
    IsString,
    IsUrl,
    Min,
} from 'class-validator';

export class CreatePressMediaDto {
    @IsString()
    @IsUrl()
    url!: string;

    @IsString()
    publicId!: string;

    @IsInt()
    @Min(1)
    pressId!: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    sortOrder?: number;
}
