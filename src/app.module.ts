import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PatientsModule } from './patients/patients.module';
import { DoctorsModule } from './doctors/doctors.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { PharmacyModule } from './pharmacy/pharmacy.module';
import { BillingModule } from './billing/billing.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { SettingsModule } from './settings/settings.module';
import { PrismaService } from './prisma/prisma.service';
import { PrismaModule } from './prisma/prisma.module';
import { HospitalService } from './hospital/hospital.service';
import { HospitalModule } from './hospital/hospital.module';
import { ReceptionistService } from './receptionist/receptionist.service';
import { ReceptionistModule } from './receptionist/receptionist.module';

@Module({
  imports: [
    AuthModule,
    UsersModule,
    PatientsModule,
    DoctorsModule,
    AppointmentsModule,
    PharmacyModule,
    BillingModule,
    DashboardModule,
    SettingsModule,
    PrismaModule,
    HospitalModule,
    ReceptionistModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService, HospitalService, ReceptionistService],
})
export class AppModule {}
