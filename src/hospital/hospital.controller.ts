// src/hospital/hospital.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { HospitalService } from './hospital.service';
import * as createHospitalDto from './dtos/create-hospital.dto';
import * as updateHospitalDto_1 from './dtos/update-hospital.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('hospitals')
@UseGuards(JwtAuthGuard, RolesGuard)
export class HospitalController {
  constructor(private readonly hospitalService: HospitalService) {}

  @Post()
  @Roles('SUPER_ADMIN')
  @UsePipes(new ZodValidationPipe(createHospitalDto.createHospitalSchema))
  create(@Body() createHospitalDto: createHospitalDto.CreateHospitalDto) {
    return this.hospitalService.create(createHospitalDto);
  }

  @Get()
  @Roles('SUPER_ADMIN', 'HOSPITAL_ADMIN')
  findAll() {
    return this.hospitalService.findAll();
  }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'HOSPITAL_ADMIN')
  findOne(@Param('id') id: string) {
    return this.hospitalService.findOne(id);
  }

  @Put(':id')
  @Roles('SUPER_ADMIN')
  @UsePipes(new ZodValidationPipe(updateHospitalDto_1.updateHospitalSchema))
  update(
    @Param('id') id: string,
    @Body() updateHospitalDto: updateHospitalDto_1.UpdateHospitalDto,
  ) {
    return this.hospitalService.update(id, updateHospitalDto);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN')
  remove(@Param('id') id: string) {
    return this.hospitalService.remove(id);
  }
}
