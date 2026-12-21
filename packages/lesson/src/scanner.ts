/** Galat baca modul, dengan nomor baris di berkas `.tex`. */
export class LessonError extends Error {
  constructor(
    pesan: string,
    readonly line: number,
  ) {
    super(`baris ${line}: ${pesan}`);
  }
}

/** Penunjuk posisi di teks LaTeX beserta pembaca bentuk dasarnya (perintah, grup, rumus). */
export class Scanner {
  pos = 0;

  constructor(readonly text: string) {}

  get done(): boolean {
    return this.pos >= this.text.length;
  }

  /** Nomor baris (mulai 1) untuk posisi tertentu. */
  line(pos = this.pos): number {
    let n = 1;
    for (let i = 0; i < pos; i++) if (this.text[i] === "\n") n++;
    return n;
  }

  fail(pesan: string, pos = this.pos): never {
    throw new LessonError(pesan, this.line(pos));
  }

  startsWith(awalan: string): boolean {
    return this.text.startsWith(awalan, this.pos);
  }

  /** Cocokkan pola tepat di posisi sekarang dan majukan; `undefined` bila tidak cocok. */
  take(pola: RegExp): RegExpExecArray | undefined {
    const lengket = new RegExp(pola.source, "y");
    lengket.lastIndex = this.pos;
    const cocok = lengket.exec(this.text);
    if (!cocok) return undefined;
    this.pos += cocok[0].length;
    return cocok;
  }

  /** Lewati komentar `%` sampai awal baris berikutnya, seperti TeX (ganti barisnya ikut hilang). */
  skipComment(): boolean {
    return this.take(/%[^\n]*(\n[ \t]*)?/) !== undefined;
  }

  /** Lewati spasi, ganti baris, dan komentar. */
  skipSpace(): void {
    while (this.take(/\s+/) || this.skipComment());
  }

  /** Nama perintah di posisi sekarang tanpa memajukan: `section*`, `textbf`, atau satu tanda baca. */
  peekCommand(): string | undefined {
    const pola = /\\([a-zA-Z]+\*?|[^a-zA-Z])/y;
    pola.lastIndex = this.pos;
    return pola.exec(this.text)?.[1];
  }

  /** Isi mentah satu grup `{…}`, kurung bersarang ikut dihitung. */
  group(): string {
    this.skipSpace();
    if (this.text[this.pos] !== "{") this.fail("seharusnya ada `{`");
    const awal = this.pos;
    let dalam = 0;
    for (; !this.done; this.pos++) {
      const c = this.text[this.pos];
      if (c === "\\") this.pos++;
      else if (c === "{") dalam++;
      else if (c === "}" && --dalam === 0) {
        this.pos++;
        return this.text.slice(awal + 1, this.pos - 1);
      }
    }
    return this.fail("kurung `{` tidak tertutup", awal);
  }

  /** Lebar `[…]` di posisi sekarang. TeX berhenti di `]` pertama yang tidak di dalam `{}`. */
  optionEnd(): number | undefined {
    if (this.text[this.pos] !== "[") return undefined;
    let dalam = 0;
    for (let i = this.pos + 1; i < this.text.length; i++) {
      const c = this.text[i];
      if (c === "\\") i++;
      else if (c === "{") dalam++;
      else if (c === "}") dalam--;
      else if (c === "]" && dalam === 0) return i;
    }
    return this.fail("`[` tidak tertutup");
  }

  /** Isi mentah sampai penutup, lalu lewati penutupnya. */
  until(penutup: string): string {
    const awal = this.pos;
    const akhir = this.text.indexOf(penutup, awal);
    if (akhir < 0) this.fail(`tidak ada penutup ${penutup}`);
    this.pos = akhir + penutup.length;
    return this.text.slice(awal, akhir);
  }

  /** Isi rumus `$…$`; `$` di dalam `\text{…}` milik rumus dalam, bukan penutup. */
  inlineMath(): string {
    const awal = this.pos++;
    let dalam = 0;
    for (; !this.done; this.pos++) {
      const c = this.text[this.pos];
      if (c === "\\") this.pos++;
      else if (c === "{") dalam++;
      else if (c === "}") dalam--;
      else if (c === "$" && dalam === 0) {
        this.pos++;
        return this.text.slice(awal + 1, this.pos - 1);
      }
    }
    return this.fail("rumus `$` tidak tertutup", awal);
  }
}
