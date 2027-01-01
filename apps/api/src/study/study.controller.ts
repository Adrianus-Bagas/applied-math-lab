import { createHash, timingSafeEqual } from "node:crypto";
import { studyEntries } from "@lab/db/lab";
import {
  Body,
  type CanActivate,
  Controller,
  type ExecutionContext,
  Get,
  Header,
  HttpCode,
  Inject,
  Injectable,
  Post,
  Query,
  ServiceUnavailableException,
  UnauthorizedException,
  UnprocessableEntityException,
  UseGuards,
} from "@nestjs/common";
import { gt, sql } from "drizzle-orm";
import type { Request } from "express";
import type { Config } from "../config.js";
import { LabConnection } from "../jobqueue/connection.js";
import { KONFIGURASI } from "../token.js";
import { MAX_ENTRIES, parseEntry, type StudyEntry } from "./entry.js";

const PAGE_SIZE = 500;
const KUNCI_TULIS = 20270104;

/** Sidik berukuran tetap, supaya perbandingan kode tidak membocorkan panjang atau awalannya. */
function digest(teks: string): Buffer {
  return createHash("sha256").update(teks).digest();
}

/** Hanya pemegang kode pribadi yang boleh lewat (`Authorization: Bearer <kode>`). */
@Injectable()
class CodeGuard implements CanActivate {
  constructor(@Inject(KONFIGURASI) private readonly konf: Config) {}

  /** 503 bila kode belum dipasang di server, 401 bila kode yang dikirim salah. */
  canActivate(konteks: ExecutionContext): boolean {
    const { kodeBelajar } = this.konf;
    if (!kodeBelajar) {
      throw new ServiceUnavailableException(
        "pencatatan nilai belum diaktifkan",
      );
    }
    const kepala =
      konteks.switchToHttp().getRequest<Request>().headers.authorization ?? "";
    const benar = digest(`Bearer ${kodeBelajar}`);
    if (!timingSafeEqual(digest(kepala), benar)) {
      throw new UnauthorizedException("kode pribadi salah");
    }
    return true;
  }
}

/**
 * Nilai dan catatan belajar Bagas dari portal. Portal menulis, lalu `otomasi` di VPS membaca dan
 * menyalinnya ke repo privat mui-catatan.
 */
@Controller("belajar/entries")
@UseGuards(CodeGuard)
export class StudyController {
  constructor(@Inject(LabConnection) private readonly koneksi: LabConnection) {}

  /** Simpan kiriman. Id yang sudah ada dilewati, jadi kiriman ulang selalu aman. */
  @Post()
  @HttpCode(200)
  async save(@Body() body: unknown): Promise<{ saved: number }> {
    const daftar = (body as { entries?: unknown } | undefined)?.entries;
    if (
      !Array.isArray(daftar) ||
      daftar.length === 0 ||
      daftar.length > MAX_ENTRIES
    ) {
      throw new UnprocessableEntityException(
        `entries harus berisi 1 sampai ${MAX_ENTRIES} kiriman`,
      );
    }
    const sah = daftar.map((x, i): StudyEntry => {
      const entri = parseEntry(x);
      if (!entri) {
        throw new UnprocessableEntityException(`entries[${i}] tidak sah`);
      }
      return entri;
    });
    await this.koneksi.db.transaction(async (tx) => {
      // Penulis bergiliran, supaya seq terlihat berurutan dan pembaca `after` tidak melewatkan baris.
      await tx.execute(sql`select pg_advisory_xact_lock(${KUNCI_TULIS})`);
      await tx
        .insert(studyEntries)
        .values(sah.map((entry) => ({ id: entry.id, entry })))
        .onConflictDoNothing();
    });
    return { saved: sah.length };
  }

  /** Kiriman setelah posisi `after`, urut penerimaan; `next` dipakai sebagai `after` berikutnya. */
  @Get()
  @Header("Cache-Control", "no-store")
  async list(
    @Query("after") after = "0",
  ): Promise<{ entries: unknown[]; next: number; more: boolean }> {
    const posisi = Number(after);
    if (!Number.isSafeInteger(posisi) || posisi < 0) {
      throw new UnprocessableEntityException("after harus bilangan bulat ≥ 0");
    }
    const baris = await this.koneksi.db
      .select({ seq: studyEntries.seq, entry: studyEntries.entry })
      .from(studyEntries)
      .where(gt(studyEntries.seq, posisi))
      .orderBy(studyEntries.seq)
      .limit(PAGE_SIZE);
    return {
      entries: baris.map((b) => b.entry),
      next: baris.at(-1)?.seq ?? posisi,
      more: baris.length === PAGE_SIZE,
    };
  }
}
