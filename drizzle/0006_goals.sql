CREATE TABLE "goals" (
	"user_id" text NOT NULL,
	"exam_id" text NOT NULL,
	"target_score" real,
	"exam_date" date,
	"skipped_at" timestamp with time zone,
	CONSTRAINT "goals_user_id_exam_id_pk" PRIMARY KEY("user_id","exam_id"),
	CONSTRAINT "goals_set_or_skipped" CHECK (("goals"."skipped_at" is null) = ("goals"."target_score" is not null or "goals"."exam_date" is not null))
);
--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_exam_id_exams_id_fk" FOREIGN KEY ("exam_id") REFERENCES "public"."exams"("id") ON DELETE no action ON UPDATE no action;