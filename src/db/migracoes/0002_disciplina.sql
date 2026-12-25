ALTER TABLE "arquivos" ADD COLUMN "disciplina" text DEFAULT 'Sem disciplina' NOT NULL;--> statement-breakpoint
ALTER TABLE "usuarios" ADD COLUMN "disciplinas" text[];