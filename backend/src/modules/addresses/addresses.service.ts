import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AddressesRepository } from './addresses.repository.js';
import { MAX_ADDRESSES_PER_USER } from './addresses.constants.js';
import { AddressResponseDto } from './dto/address-response.dto.js';
import { CreateAddressDto } from './dto/create-address.dto.js';
import { UpdateAddressDto } from './dto/update-address.dto.js';

@Injectable()
export class AddressesService {
  constructor(private readonly addresses: AddressesRepository) {}

  async list(userId: string): Promise<AddressResponseDto[]> {
    return (await this.addresses.findAll(userId)).map((a) =>
      AddressResponseDto.from(a),
    );
  }

  async create(
    userId: string,
    dto: CreateAddressDto,
  ): Promise<AddressResponseDto> {
    const address = await this.addresses.transaction(async (tx) => {
      await this.addresses.lockUser(userId, tx);
      const count = await this.addresses.count(userId, tx);
      if (count >= MAX_ADDRESSES_PER_USER) {
        throw new ConflictException(
          `At most ${MAX_ADDRESSES_PER_USER} addresses per account`,
        );
      }
      const isDefault = count === 0 || dto.isDefault === true;
      if (isDefault) await this.addresses.unsetDefault(userId, tx);
      return this.addresses.create(userId, { ...dto, isDefault }, tx);
    });
    return AddressResponseDto.from(address);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateAddressDto,
  ): Promise<AddressResponseDto> {
    const address = await this.addresses.transaction(async (tx) => {
      await this.addresses.lockUser(userId, tx);
      const existing = await this.addresses.findOne(userId, id, tx);
      if (!existing) throw new NotFoundException('Address not found');

      const { isDefault, ...data } = dto;
      if (isDefault === true) {
        await this.addresses.unsetDefault(userId, tx, id);
      }
      const keepDefault = existing.isDefault && isDefault === false;
      return this.addresses.update(
        id,
        {
          ...data,
          ...(isDefault !== undefined && !keepDefault && { isDefault }),
        },
        tx,
      );
    });
    return AddressResponseDto.from(address);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.addresses.transaction(async (tx) => {
      await this.addresses.lockUser(userId, tx);
      const existing = await this.addresses.findOne(userId, id, tx);
      if (!existing) throw new NotFoundException('Address not found');
      await this.addresses.delete(id, tx);
      if (existing.isDefault) {
        const next = await this.addresses.findOldest(userId, tx);
        if (next) await this.addresses.update(next.id, { isDefault: true }, tx);
      }
    });
  }
}
