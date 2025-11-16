import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  HttpCode,
} from '@nestjs/common';
import { PatientsService } from './patients.service';
import * as patientDto from './dtos/patient.dto';

@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Post()
  create(@Body() createPatientDto: patientDto.CreatePatientDto) {
    return this.patientsService.create(createPatientDto);
  }

  @Get()
  findAll(@Query() query: patientDto.ListPatientsQueryDto) {
    return this.patientsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.patientsService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: patientDto.UpdatePatientDto) {
    return this.patientsService.update(id, dto);
  }

  @Delete('soft/:id')
  softDelete(@Param('id') id: string) {
    return this.patientsService.softDelete(id);
  }

  @Put('restore/:id')
  restore(@Param('id') id: string) {
    return this.patientsService.restore(id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.patientsService.remove(id);
  }
}
