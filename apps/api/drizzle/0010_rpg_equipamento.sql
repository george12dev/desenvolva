CREATE TABLE "equipment" (
	"user_id" uuid NOT NULL,
	"slot" text NOT NULL,
	"item_id" text NOT NULL,
	CONSTRAINT "equipment_user_id_slot_pk" PRIMARY KEY("user_id","slot")
);
--> statement-breakpoint
CREATE TABLE "item_sockets" (
	"user_id" uuid NOT NULL,
	"item_id" text NOT NULL,
	"idx" smallint NOT NULL,
	"monster_id" text NOT NULL,
	CONSTRAINT "item_sockets_user_id_item_id_idx_pk" PRIMARY KEY("user_id","item_id","idx")
);
--> statement-breakpoint
CREATE TABLE "user_items" (
	"user_id" uuid NOT NULL,
	"item_id" text NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_items_user_id_item_id_pk" PRIMARY KEY("user_id","item_id")
);
