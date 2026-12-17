import { KindTidakDikenal, PayloadTidakSah } from "@lab/jobqueue";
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
export class SaringanGalat implements ExceptionFilter {
  private readonly log = new Logger("api");

  catch(galat: unknown, host: ArgumentsHost): void {
    const [status, pesan] = this.terjemahkan(galat);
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

  private terjemahkan(galat: unknown): [number, string] {
    if (galat instanceof PayloadTidakSah || galat instanceof KindTidakDikenal) {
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
