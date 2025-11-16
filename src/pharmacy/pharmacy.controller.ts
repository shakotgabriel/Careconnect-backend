import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { PharmacyService } from './pharmacy.service';
import { Prisma } from '@prisma/client';

@Controller('pharmacy')
export class PharmacyController {
  constructor(private readonly pharmacyService: PharmacyService) {}

  // ---------------- Pharmacy Items ----------------

  @Post('items')
  async createItem(@Body() data: Prisma.PharmacyItemCreateInput) {
    return this.pharmacyService.createItem(data);
  }

  @Get('items')
  async listItems(
    @Query('pharmacistId') pharmacistId?: string,
    @Query('hospitalId') hospitalId?: string,
  ) {
    return this.pharmacyService.listItems(pharmacistId, hospitalId);
  }

  @Get('items/:id')
  async getItem(@Param('id', ParseUUIDPipe) id: string) {
    return this.pharmacyService.findItem(id);
  }

  @Patch('items/:id')
  async updateItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: Prisma.PharmacyItemUpdateInput,
  ) {
    return this.pharmacyService.updateItem(id, data);
  }

  @Delete('items/:id')
  async deleteItem(@Param('id', ParseUUIDPipe) id: string) {
    return this.pharmacyService.deleteItem(id);
  }

  @Patch('items/:id/stock')
  async updateStock(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('quantity') quantity: number,
  ) {
    return this.pharmacyService.updateStock(id, quantity);
  }

  @Get('items/low-stock')
  async getLowStockItems(
    @Query('threshold') threshold?: number,
    @Query('hospitalId') hospitalId?: string,
  ) {
    return this.pharmacyService.getLowStockItems(threshold, hospitalId);
  }

  // ---------------- Prescriptions ----------------

  @Post('prescriptions')
  async createPrescription(@Body() data: Prisma.PrescriptionCreateInput) {
    return this.pharmacyService.createPrescription(data);
  }

  @Get('prescriptions')
  async listPrescriptions(
    @Query('pharmacistId') pharmacistId?: string,
    @Query('doctorId') doctorId?: string,
    @Query('patientId') patientId?: string,
    @Query('hospitalId') hospitalId?: string,
  ) {
    return this.pharmacyService.listPrescriptions({
      pharmacistId,
      doctorId,
      patientId,
      hospitalId,
    });
  }

  @Get('prescriptions/:id')
  async getPrescription(@Param('id', ParseUUIDPipe) id: string) {
    return this.pharmacyService.findPrescription(id);
  }

  @Patch('prescriptions/:id')
  async updatePrescription(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: Prisma.PrescriptionUpdateInput,
  ) {
    return this.pharmacyService.updatePrescription(id, data);
  }

  @Patch('prescriptions/:id/dispense')
  async dispensePrescription(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('pharmacistId') pharmacistId: string,
  ) {
    return this.pharmacyService.dispensePrescription(id, pharmacistId);
  }

  @Delete('prescriptions/:id')
  async deletePrescription(@Param('id', ParseUUIDPipe) id: string) {
    return this.pharmacyService.deletePrescription(id);
  }
}
