CREATE TABLE "used_allowance" (
	"period" text NOT NULL,
	"who" text NOT NULL,
	"n" integer NOT NULL,
	CONSTRAINT "used_allowance_period_who_pk" PRIMARY KEY("period","who")
);
