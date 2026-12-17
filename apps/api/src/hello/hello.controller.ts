import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  Res,
  Sse,
} from "@nestjs/common";
import type { Response } from "express";
import { JobService } from "../jobqueue/job.service.js";

const KIND = "lab.stats.summary";

/** Walking skeleton: satu job contoh yang melewati semua lapisan Lab. */
@Controller("hello/jobs")
export class HelloController {
  constructor(@Inject(JobService) private readonly job: JobService) {}

  /** Ajukan job; 202 dengan `Location` ke rute hasilnya. */
  @Post()
  @HttpCode(202)
  async submit(
    @Body() payload: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (payload === undefined) {
      throw new BadRequestException("body harus JSON (application/json)");
    }
    const id = await this.job.submit({
      kind: KIND,
      schemaVersion: 1,
      payload,
    });
    res.location(`/hello/jobs/${id}`);
    return { id, status: "queued" };
  }

  /** Keadaan terkini satu job. */
  @Get(":id")
  read(@Param("id") id: string) {
    return this.job.read(id, KIND);
  }

  /** SSE: snapshot job setiap kali berubah. */
  @Sse(":id/events")
  stream(@Param("id") id: string) {
    return this.job.stream(id, KIND);
  }
}
