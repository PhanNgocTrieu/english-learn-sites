CREATE TABLE "attempt_questions" (
	"attempt_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"question_version_id" uuid NOT NULL,
	"selected_key" text,
	"selected_at" timestamp with time zone,
	"marked" boolean DEFAULT false NOT NULL,
	"confirmed_at" timestamp with time zone,
	"is_correct" boolean,
	CONSTRAINT "attempt_questions_attempt_id_position_pk" PRIMARY KEY("attempt_id","position"),
	CONSTRAINT "attempt_questions_correct" CHECK ("attempt_questions"."is_correct" is not true or "attempt_questions"."selected_key" is not null)
);
--> statement-breakpoint
CREATE TABLE "attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"mode" text NOT NULL,
	"part_id" uuid,
	"status" text DEFAULT 'in_progress' NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"deadline_at" timestamp with time zone,
	"submitted_at" timestamp with time zone,
	CONSTRAINT "attempts_mode" CHECK ("attempts"."mode" in ('practice', 'mock')),
	CONSTRAINT "attempts_status" CHECK ("attempts"."status" in ('in_progress', 'submitted', 'abandoned')),
	CONSTRAINT "attempts_practice_part" CHECK ("attempts"."mode" <> 'practice' or "attempts"."part_id" is not null),
	CONSTRAINT "attempts_submitted" CHECK (("attempts"."status" = 'submitted') = ("attempts"."submitted_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "attempt_questions" ADD CONSTRAINT "attempt_questions_attempt_id_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_questions" ADD CONSTRAINT "attempt_questions_question_version_id_question_versions_id_fk" FOREIGN KEY ("question_version_id") REFERENCES "public"."question_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_part_id_exam_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."exam_parts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attempt_questions_version" ON "attempt_questions" USING btree ("question_version_id");--> statement-breakpoint
CREATE INDEX "attempts_user" ON "attempts" USING btree ("user_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "attempts_one_practice_per_part" ON "attempts" USING btree ("user_id","part_id") WHERE "attempts"."status" = 'in_progress' and "attempts"."mode" = 'practice';