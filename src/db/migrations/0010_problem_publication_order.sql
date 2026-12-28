CREATE INDEX "problem_statements_public_reference_order_idx" ON "problem_statements" USING btree ("is_published","created_at","reference_code","id");--> statement-breakpoint
CREATE INDEX "problem_statements_domain_reference_order_idx" ON "problem_statements" USING btree ("domain_id","is_published","created_at","reference_code","id");--> statement-breakpoint
DROP INDEX "problem_statements_publication_order_idx";--> statement-breakpoint
DROP INDEX "problem_statements_domain_publication_order_idx";
