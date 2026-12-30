CREATE TABLE "review_cards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"question_id" uuid,
	"term" text,
	"meaning_vi" text,
	"context" text,
	"fsrs_state" jsonb NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "review_cards_kind" CHECK (("review_cards"."kind" = 'question' and "review_cards"."question_id" is not null and "review_cards"."term" is null)
        or ("review_cards"."kind" = 'vocab' and "review_cards"."question_id" is null and "review_cards"."term" is not null and "review_cards"."meaning_vi" is not null)),
	CONSTRAINT "review_cards_text" CHECK (char_length("review_cards"."term") between 1 and 100 and char_length("review_cards"."meaning_vi") between 1 and 300 and char_length("review_cards"."context") <= 500)
);
--> statement-breakpoint
CREATE TABLE "review_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"card_id" uuid NOT NULL,
	"rating" text NOT NULL,
	"reviewed_at" timestamp with time zone NOT NULL,
	"fsrs_log" jsonb NOT NULL,
	CONSTRAINT "review_logs_rating" CHECK ("review_logs"."rating" in ('again', 'hard', 'good', 'easy'))
);
--> statement-breakpoint
ALTER TABLE "review_cards" ADD CONSTRAINT "review_cards_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_cards" ADD CONSTRAINT "review_cards_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_logs" ADD CONSTRAINT "review_logs_card_id_review_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."review_cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "review_cards_due" ON "review_cards" USING btree ("user_id","due_at");--> statement-breakpoint
CREATE UNIQUE INDEX "review_cards_question" ON "review_cards" USING btree ("user_id","question_id");--> statement-breakpoint
CREATE UNIQUE INDEX "review_cards_term" ON "review_cards" USING btree ("user_id",lower("term"));--> statement-breakpoint
CREATE INDEX "review_logs_card" ON "review_logs" USING btree ("card_id");