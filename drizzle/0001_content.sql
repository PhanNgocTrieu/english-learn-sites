CREATE TABLE "content_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"part_id" uuid NOT NULL,
	"external_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_items_external_id_unique" UNIQUE("external_id")
);
--> statement-breakpoint
CREATE TABLE "item_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"passages" jsonb NOT NULL,
	"glossary" jsonb NOT NULL,
	"fingerprint" text NOT NULL,
	"origin" text,
	"source_name" text,
	"source_url" text,
	"license" text,
	"attribution_required" boolean DEFAULT false NOT NULL,
	"attribution_text" text,
	"reviewed_by" text,
	"reviewed_at" timestamp with time zone,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "item_versions_item_version" UNIQUE("item_id","version"),
	CONSTRAINT "item_versions_status" CHECK ("item_versions"."status" in ('draft', 'approved', 'published', 'withdrawn', 'superseded')),
	CONSTRAINT "item_versions_origin" CHECK ("item_versions"."origin" in ('ai_draft', 'curated', 'adapted')),
	CONSTRAINT "item_versions_reviewed" CHECK ("item_versions"."status" = 'draft' or (
        "item_versions"."reviewed_by" is not null
        and "item_versions"."reviewed_at" is not null
        and "item_versions"."origin" is not null
        and coalesce(trim("item_versions"."source_name"), '') <> ''
        and coalesce(trim("item_versions"."license"), '') <> ''
        and (not "item_versions"."attribution_required" or coalesce(trim("item_versions"."attribution_text"), '') <> '')
      )),
	CONSTRAINT "item_versions_published" CHECK ("item_versions"."status" in ('draft', 'approved') or "item_versions"."published_at" is not null)
);
--> statement-breakpoint
CREATE TABLE "question_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"item_version_id" uuid NOT NULL,
	"stem" text NOT NULL,
	"choices" jsonb NOT NULL,
	"correct_key" text NOT NULL,
	"explanation_vi" text NOT NULL,
	CONSTRAINT "question_versions_version_question" UNIQUE("item_version_id","question_id")
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "questions_item_position" UNIQUE("item_id","position")
);
--> statement-breakpoint
ALTER TABLE "exam_parts" DROP CONSTRAINT "exam_parts_choice_count";--> statement-breakpoint
ALTER TABLE "exam_parts" ADD COLUMN "format" text DEFAULT 'reading' NOT NULL;--> statement-breakpoint
ALTER TABLE "content_items" ADD CONSTRAINT "content_items_part_id_exam_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."exam_parts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_versions" ADD CONSTRAINT "item_versions_item_id_content_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."content_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_versions" ADD CONSTRAINT "item_versions_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_versions" ADD CONSTRAINT "question_versions_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_versions" ADD CONSTRAINT "question_versions_item_version_id_item_versions_id_fk" FOREIGN KEY ("item_version_id") REFERENCES "public"."item_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_item_id_content_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."content_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "item_versions_one_published" ON "item_versions" USING btree ("item_id") WHERE "item_versions"."status" = 'published';--> statement-breakpoint
CREATE UNIQUE INDEX "item_versions_one_working" ON "item_versions" USING btree ("item_id") WHERE "item_versions"."status" in ('draft', 'approved');--> statement-breakpoint
CREATE INDEX "item_versions_fingerprint" ON "item_versions" USING btree ("fingerprint");--> statement-breakpoint
ALTER TABLE "exam_parts" ADD CONSTRAINT "exam_parts_format" CHECK ("exam_parts"."format" in ('sentence', 'cloze', 'reading'));--> statement-breakpoint
ALTER TABLE "exam_parts" ADD CONSTRAINT "exam_parts_choice_count" CHECK ("exam_parts"."choice_count" between 2 and 26);