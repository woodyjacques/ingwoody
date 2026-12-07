import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Deja pasar siempre; si viene un token válido, req.user queda definido. */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = any>(err: any, user: any): TUser {
    if (err || !user) return null as TUser;
    return user as TUser;
  }
}
