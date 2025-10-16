import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { ApiAccessLogService } from '../../api-access-log/api-access-log.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ApiAccessLoggingInterceptor implements NestInterceptor {
  constructor(
    private readonly apiAccessLogService: ApiAccessLogService,
    private readonly configService: ConfigService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const isEnabled = this.configService.get<boolean>(
      'ENABLE_API_ACCESS_LOGGING',
      true,
    );

    if (!isEnabled) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    // Extract request details
    const endpoint = request.url;
    const method = request.method;
    const userAgent = request.headers['user-agent'];

    // Get IP address (handle proxies)
    const ipAddress =
      request.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      request.headers['x-real-ip'] ||
      request.ip ||
      request.connection?.remoteAddress ||
      'unknown';

    // Get user ID if authenticated
    const userId = request.user?.sub || request.user?.userId;

    return next.handle().pipe(
      tap({
        next: () => {
          // Log successful request
          this.apiAccessLogService.logAccess({
            userId,
            ipAddress,
            endpoint,
            method,
            statusCode: response.statusCode,
            userAgent,
          });
        },
        error: (error) => {
          // Log failed request
          this.apiAccessLogService.logAccess({
            userId,
            ipAddress,
            endpoint,
            method,
            statusCode: error.status || 500,
            userAgent,
          });
        },
      }),
    );
  }
}
