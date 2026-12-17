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

  @Post()
  @HttpCode(202)
  async ajukan(
    @Body() payload: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (payload === undefined) {
      throw new BadRequestException("body harus JSON (application/json)");
    }
    const id = await this.job.ajukan({
      kind: KIND,
      schemaVersion: 1,
      payload,
    });
    res.location(`/hello/jobs/${id}`);
    return { id, status: "queued" };
  }

  @Get(":id")
  baca(@Param("id") id: string) {
    return this.job.baca(id, KIND);
  }

  @Sse(":id/events")
  alirkan(@Param("id") id: string) {
    return this.job.alirkan(id, KIND);
  }
}
