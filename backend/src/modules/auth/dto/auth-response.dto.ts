import { UserResponseDto } from '../../users/dto/user-response.dto.js';

export class AuthResponseDto {
  accessToken: string;
  expiresIn: number;
  user: UserResponseDto;
}
