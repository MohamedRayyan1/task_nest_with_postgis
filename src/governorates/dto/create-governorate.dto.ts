import {
  IsNotEmpty,
  IsObject,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateGovernorateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsObject()
  geometry: {
    type: 'MultiPolygon';
    coordinates: number[][][][];
  };
}