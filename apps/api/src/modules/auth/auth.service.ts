import { Injectable } from "@nestjs/common";

@Injectable()
export class AuthService {
  validateAccessToken(token?: string) {
    return Boolean(token);
  }
}
