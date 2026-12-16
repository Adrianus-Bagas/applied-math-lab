CREATE TABLE "harga_harian" (
	"sumber" text NOT NULL,
	"tanggal" date NOT NULL,
	"wilayah_kode" text NOT NULL,
	"komoditas" text NOT NULL,
	"tingkat" text NOT NULL,
	"harga" numeric(12, 2),
	"satuan" text NOT NULL,
	"diambil_pada" timestamp with time zone NOT NULL,
	"arsip" text NOT NULL,
	CONSTRAINT "harga_harian_sumber_wilayah_kode_komoditas_tingkat_tanggal_pk" PRIMARY KEY("sumber","wilayah_kode","komoditas","tingkat","tanggal")
);
--> statement-breakpoint
CREATE TABLE "komoditas" (
	"kode" text PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	"satuan" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pengambilan" (
	"arsip" text PRIMARY KEY NOT NULL,
	"sumber" text NOT NULL,
	"kunci" text NOT NULL,
	"diambil_pada" timestamp with time zone NOT NULL,
	"baris" integer NOT NULL,
	"ditolak" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pos_tma" (
	"sumber" text NOT NULL,
	"pos_id" text NOT NULL,
	"nama" text NOT NULL,
	"aliran" text,
	"lintang" double precision,
	"bujur" double precision,
	"siaga1_cm" numeric(7, 1),
	"siaga2_cm" numeric(7, 1),
	"siaga3_cm" numeric(7, 1),
	"diambil_pada" timestamp with time zone NOT NULL,
	CONSTRAINT "pos_tma_sumber_pos_id_pk" PRIMARY KEY("sumber","pos_id")
);
--> statement-breakpoint
CREATE TABLE "tma" (
	"sumber" text NOT NULL,
	"pos_id" text NOT NULL,
	"waktu" timestamp with time zone NOT NULL,
	"tinggi_cm" numeric(7, 1),
	"status" text,
	"diambil_pada" timestamp with time zone NOT NULL,
	"arsip" text NOT NULL,
	CONSTRAINT "tma_sumber_pos_id_waktu_pk" PRIMARY KEY("sumber","pos_id","waktu")
);
--> statement-breakpoint
CREATE TABLE "wilayah" (
	"kode" text PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	"lintang" double precision,
	"bujur" double precision
);
--> statement-breakpoint
ALTER TABLE "harga_harian" ADD CONSTRAINT "harga_harian_wilayah_kode_wilayah_kode_fk" FOREIGN KEY ("wilayah_kode") REFERENCES "public"."wilayah"("kode") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "harga_harian" ADD CONSTRAINT "harga_harian_komoditas_komoditas_kode_fk" FOREIGN KEY ("komoditas") REFERENCES "public"."komoditas"("kode") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "harga_harian_tanggal_idx" ON "harga_harian" USING btree ("sumber","tanggal");--> statement-breakpoint
CREATE INDEX "pengambilan_sumber_idx" ON "pengambilan" USING btree ("sumber","diambil_pada");