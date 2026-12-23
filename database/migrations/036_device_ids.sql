-- Give existing sessions a separate, non-secret identifier for remote sign-out.
UPDATE login_sessions
SET state=jsonb_set(state,'{device}',to_jsonb(replace(gen_random_uuid()::text,'-','')))
WHERE NOT (state ? 'device');
