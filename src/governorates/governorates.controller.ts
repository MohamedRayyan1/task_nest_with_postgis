import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { GovernoratesService } from './governorates.service';
import { CreateGovernorateDto } from './dto/create-governorate.dto';

@Controller('governorates')
export class GovernoratesController {
  constructor(
    private readonly governorateService: GovernoratesService,
  ) {}

    @Post()
  async create(@Body() dto: CreateGovernorateDto) {
    return this.governorateService.create(dto);
  }

  @Get()
async findAll() {
  return this.governorateService.findAll();
}

@Get(':id/area')
async getArea(@Param('id') id: string) {
  return this.governorateService.getArea(Number(id));
}

@Post('distance')
async getDistance(
  @Body('from') from: string,
  @Body('to') to: string,
) {
  return this.governorateService.getDistance(
    Number(from),
    Number(to),
  );
}



@Get('locate')
async locate(
  @Query('lng') lng: string,
  @Query('lat') lat: string,
) {
  return this.governorateService.locate(
    Number(lng),
    Number(lat),
  );
}





@Get(':id/buffer')
async getBuffer(
  @Param('id') id: string,
  @Query('distance') distance: string,
) {
  return this.governorateService.getBuffer(
    Number(id),
    Number(distance),
  );
}



}