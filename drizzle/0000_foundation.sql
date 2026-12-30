CREATE TABLE "blueprint_parts" (
	"blueprint_id" uuid NOT NULL,
	"part_id" uuid NOT NULL,
	"question_count" integer NOT NULL,
	"item_count" integer,
	"multi_passage_question_count" integer,
	CONSTRAINT "blueprint_parts_blueprint_id_part_id_pk" PRIMARY KEY("blueprint_id","part_id"),
	CONSTRAINT "blueprint_parts_question_count" CHECK ("blueprint_parts"."question_count" > 0),
	CONSTRAINT "blueprint_parts_item_count" CHECK ("blueprint_parts"."item_count" between 1 and "blueprint_parts"."question_count"),
	CONSTRAINT "blueprint_parts_multi_passage" CHECK ("blueprint_parts"."multi_passage_question_count" between 0 and "blueprint_parts"."question_count")
);
--> statement-breakpoint
CREATE TABLE "exam_blueprints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"exam_id" text NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"duration_seconds" integer NOT NULL,
	CONSTRAINT "exam_blueprints_exam_code" UNIQUE("exam_id","code"),
	CONSTRAINT "exam_blueprints_duration" CHECK ("exam_blueprints"."duration_seconds" > 0)
);
--> statement-breakpoint
CREATE TABLE "exam_parts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"exam_id" text NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"position" integer NOT NULL,
	"choice_count" integer NOT NULL,
	CONSTRAINT "exam_parts_exam_code" UNIQUE("exam_id","code"),
	CONSTRAINT "exam_parts_choice_count" CHECK ("exam_parts"."choice_count" >= 2)
);
--> statement-breakpoint
CREATE TABLE "exams" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"score_min" real NOT NULL,
	"score_max" real NOT NULL,
	"score_step" real NOT NULL,
	"disclaimer" text NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	CONSTRAINT "exams_score_range" CHECK ("exams"."score_min" < "exams"."score_max" and "exams"."score_step" > 0)
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"role" text DEFAULT 'learner' NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email"),
	CONSTRAINT "user_role_valid" CHECK ("user"."role" in ('learner', 'admin'))
);
--> statement-breakpoint
ALTER TABLE "blueprint_parts" ADD CONSTRAINT "blueprint_parts_blueprint_id_exam_blueprints_id_fk" FOREIGN KEY ("blueprint_id") REFERENCES "public"."exam_blueprints"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blueprint_parts" ADD CONSTRAINT "blueprint_parts_part_id_exam_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."exam_parts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam_blueprints" ADD CONSTRAINT "exam_blueprints_exam_id_exams_id_fk" FOREIGN KEY ("exam_id") REFERENCES "public"."exams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam_parts" ADD CONSTRAINT "exam_parts_exam_id_exams_id_fk" FOREIGN KEY ("exam_id") REFERENCES "public"."exams"("id") ON DELETE no action ON UPDATE no action;