import type { Prisma } from '@prisma/client';
import { Vehicle } from '../entities/vehicle.entity';

export interface IVehicleRepository {
  findById(id: string): Promise<Vehicle | null>;
  findByVin(vin: string): Promise<Vehicle | null>;
  save(vehicle: Vehicle): Promise<void>;
  update(vehicle: Vehicle, tx?: Prisma.TransactionClient): Promise<void>;
}
