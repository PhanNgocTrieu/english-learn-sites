CREATE TABLE "test_form_items" (
	"form_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"item_id" uuid NOT NULL,
	CONSTRAINT "test_form_items_form_id_position_pk" PRIMARY KEY("form_id","position"),
	CONSTRAINT "test_form_items_item" UNIQUE("form_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "test_forms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"blueprint_id" uuid NOT NULL,
	"title" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "test_forms_status" CHECK ("test_forms"."status" in ('draft', 'published', 'withdrawn'))
);
--> statement-breakpoint
ALTER TABLE "attempts" ADD COLUMN "form_id" uuid;--> statement-breakpoint
ALTER TABLE "test_form_items" ADD CONSTRAINT "test_form_items_form_id_test_forms_id_fk" FOREIGN KEY ("form_id") REFERENCES "public"."test_forms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_form_items" ADD CONSTRAINT "test_form_items_item_id_content_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."content_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_forms" ADD CONSTRAINT "test_forms_blueprint_id_exam_blueprints_id_fk" FOREIGN KEY ("blueprint_id") REFERENCES "public"."exam_blueprints"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_form_id_test_forms_id_fk" FOREIGN KEY ("form_id") REFERENCES "public"."test_forms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "attempts_one_mock" ON "attempts" USING btree ("user_id") WHERE "attempts"."status" = 'in_progress' and "attempts"."mode" = 'mock';--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_mock_form" CHECK ("attempts"."mode" <> 'mock' or ("attempts"."form_id" is not null and "attempts"."deadline_at" is not null));