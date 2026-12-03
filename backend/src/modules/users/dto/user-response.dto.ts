import { Role, User } from '../../../generated/prisma/client.js';

export class UserResponseDto {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  createdAt: Date;

  static from(user: User): UserResponseDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}
