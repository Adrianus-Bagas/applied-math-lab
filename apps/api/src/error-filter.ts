import { InvalidPayloadError, UnknownKindError } from "@lab/jobqueue";
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from "@nestjs/common";
import type { Response } from "express";

/** Semua galat dibalas dengan bentuk seragam {"error": "..."}; rincian 5xx hanya ke log. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly log = new Logger("api");

  /** Balas galat ke klien; yang tidak terduga (5xx) dicatat lengkap ke log. */
  catch(galat: unknown, host: ArgumentsHost): void {
    const [status, pesan] = this.translate(galat);
    // HttpException dilempar sengaja dan sudah dicatat di tempatnya.
    if (status >= 500 && !(galat instanceof HttpException)) {
      this.log.error(galat);
    }
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) {
      res.end(); // stream SSE sudah berjalan; klien menyambung ulang sendiri
      return;
    }
    res.status(status).json({ error: pesan });
  }

  /** Galat → [status HTTP, pesan untuk klien]. */
  private translate(galat: unknown): [number, string] {
    if (
      galat instanceof InvalidPayloadError ||
      galat instanceof UnknownKindError
    ) {
      return [422, galat.message];
    }
    if (galat instanceof HttpException) {
      return [galat.getStatus(), galat.message];
    }
    // Galat body-parser (http-errors): JSON rusak 400, terlalu besar 413.
    if (
      galat instanceof Error &&
      "status" in galat &&
      typeof galat.status === "number" &&
      galat.status >= 400 &&
      galat.status < 500
    ) {
      return [galat.status, galat.message];
    }
    return [500, "kesalahan di server"];
  }
}
