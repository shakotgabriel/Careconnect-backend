import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { DoctorsService } from './doctors.service';
import { z } from 'zod';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

// Zod schemas
const createDoctorSchema = z.object({
  userId: z.string().uuid(),
  hospitalId: z.string().uuid(),
  specialization: z.string().optional(),
});

const updateDoctorSchema = z.object({
  specialization: z.string().optional(),
});

const listDoctorsSchema = z.object({
  hospitalId: z.string().uuid().optional(),
  search: z.string().optional(),
  page: z.coerce.number().optional().default(1),
  limit: z.coerce.number().optional().default(10),
});

@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Post()
  async create(
    @Body(new ZodValidationPipe(createDoctorSchema))
    body: z.infer<typeof createDoctorSchema>,
  ) {
    return this.doctorsService.create(body);
  }

  @Get()
  async findAll(
    @Query(new ZodValidationPipe(listDoctorsSchema))
    query: z.infer<typeof listDoctorsSchema>,
  ) {
    return this.doctorsService.findAll(query);
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.doctorsService.findOne(id);
  }

  @Put(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateDoctorSchema))
    body: z.infer<typeof updateDoctorSchema>,
  ) {
    return this.doctorsService.update(id, body);
  }

  @Patch(':id/deactivate')
  @HttpCode(HttpStatus.OK)
  async deactivate(@Param('id', ParseUUIDPipe) id: string) {
    return this.doctorsService.deactivate(id);
  }

  @Patch(':id/reactivate')
  @HttpCode(HttpStatus.OK)
  async reactivate(@Param('id', ParseUUIDPipe) id: string) {
    return this.doctorsService.reactivate(id);
  }
}
