import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import type { IVehicleRepository } from '../../domain/repositories/vehicle.repository.interface';
import { Vehicle } from '../../domain/entities/vehicle.entity';
import { VehicleMapper } from '../persistence/vehicle.mapper';

@Injectable()
export class PrismaVehicleRepository implements IVehicleRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Vehicle | null> {
    const row = await this.prisma.vehicle.findUnique({
      where: { id },
    });
    return row ? VehicleMapper.toDomain(row) : null;
  }

  async findByVin(vin: string): Promise<Vehicle | null> {
    const row = await this.prisma.vehicle.findUnique({
      where: { vin },
    });
    return row ? VehicleMapper.toDomain(row) : null;
  }

  async save(vehicle: Vehicle): Promise<void> {
    await this.prisma.vehicle.create({
      data: VehicleMapper.toCreateData(vehicle),
    });
  }

  async update(vehicle: Vehicle, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    await client.vehicle.update({
      where: { id: vehicle.id },
      data: VehicleMapper.toUpdateData(vehicle),
    });
  }
}
