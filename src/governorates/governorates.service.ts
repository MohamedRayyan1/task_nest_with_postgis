
import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateGovernorateDto } from './dto/create-governorate.dto';

@Injectable()
export class GovernoratesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateGovernorateDto)
  {
    const geometry = dto.geometry ;
    const validation = await this.prisma.$queryRaw<any[]>`
      SELECT
        ST_IsValid(
          ST_GeomFromGeoJSON(${geometry})
        ) AS valid,
        GeometryType(
          ST_GeomFromGeoJSON(${geometry})
        ) AS type
    `;

    if (!validation[0].valid) {
      throw new BadRequestException('Invalid geometry');
    }

    if (validation[0].type !== 'MULTIPOLYGON') {
      throw new BadRequestException('Geometry must be MultiPolygon');
    }

    const overlap = await this.prisma.$queryRaw<any[]>`
      SELECT EXISTS (
        SELECT 1
        FROM governorate
        WHERE ST_Area(
          ST_Intersection(
            geom,
            ST_Transform(
              ST_SetSRID(
                ST_GeomFromGeoJSON(${geometry}),
                4326
              ),
              32637
            )
          )
        ) > 0
      ) AS overlap
    `;

    if (overlap[0].overlap) {
      throw new ConflictException(
        'Governorate overlaps with another governorate',
      );
    }

    const result = await this.prisma.$queryRaw<any[]>`
      INSERT INTO public.governorate (name, geom)
      VALUES (
        ${dto.name},
        ST_Transform(
          ST_SetSRID(
            ST_GeomFromGeoJSON(${geometry}),
            4326
          ),
          32637
        )
      )
      RETURNING id, name
    `;

    return {
    message: 'Governorate created successfully',
    data: {
        id: Number(result[0].id),
        name: result[0].name,
    },
    };
  }


async findAll() 
{
  const result = await this.prisma.$queryRaw<any[]>`
    SELECT
      id,
      name,
      ST_AsGeoJSON(
        ST_Transform(geom, 4326)
      ) AS geometry
    FROM governorate
  `;

  return {
    governorates: result.map((governorate) => ({
      id: Number(governorate.id),
      name: governorate.name,
      geometry: governorate.geometry,
    })),
  };
}


async getArea(id: number) 
{
  const result = await this.prisma.$queryRaw<any>`
    SELECT id, name,
      ST_Area(geom) AS area
      FROM governorate
      WHERE id = ${id}`;

  if (result.length === 0) {
    throw new NotFoundException('Governorate not found');
  }

  return {
    id: Number(result[0].id),
    name: result[0].name,
    AreaInSquareMeters: Number(result[0].area),
    areaInHectares: Number(result[0].area)/10000,
  };

}


async getDistance(from: number, to: number)
{
  const result = await this.prisma.$queryRaw<any[]>`
    SELECT
      g1.name AS from_name,
      g2.name AS to_name,
      ST_Distance(
        ST_Centroid(g1.geom),
        ST_Centroid(g2.geom)
      ) AS distance
    FROM governorate g1
    JOIN governorate g2
      ON g1.id = ${from}
     AND g2.id = ${to}
  `;

  if (result.length === 0) {
    throw new NotFoundException('One or both governorates not found');
  }

  return {
    from: result[0].from_name,
    to: result[0].to_name,
    distanceInMeters: result[0].distance,
    distanceInKilometers: result[0].distance / 1000,
  };
}


async locate(lng: number, lat: number) 
{
  const result = await this.prisma.$queryRaw<any[]>`
    SELECT name
    FROM governorate
    WHERE ST_Within(
      ST_Transform(
        ST_SetSRID(
          ST_MakePoint(${lng}, ${lat}),
          4326
        ),
        32637
      ),
      geom
    )
    LIMIT 1
  `;

  if (result.length === 0) {
    throw new NotFoundException('No governorate found at this location');
  }

  return {
    name: result[0].name,
  };
}





async getBuffer(id: number, distance: number) 
{
  const result = await this.prisma.$queryRaw<any[]>`
    SELECT
      id,
      name,
      ST_AsGeoJSON(
        ST_Transform(
          ST_Buffer(geom, ${distance}),
          4326
        )
      ) AS geometry
    FROM governorate
    WHERE id = ${id}
  `;

  if (result.length === 0) {
    throw new NotFoundException('Governorate not found');
  }

  return {
    id: Number(result[0].id),
    name: result[0].name,
    distanceInMeters: distance,
    geometry: result[0].geometry,
  };
}



}
