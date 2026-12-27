-- Remove the legacy global lead sequence.
-- Lead codes are now generated through tenant-scoped entity sequences.
DROP SEQUENCE IF EXISTS "lead_code_seq";