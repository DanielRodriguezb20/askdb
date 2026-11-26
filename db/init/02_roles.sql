-- AskDB - Roles y privilegios
-- Contraseñas solo para desarrollo local. En producción se usan secretos.

CREATE ROLE askdb_readonly LOGIN PASSWORD 'askdb_readonly_dev';
CREATE ROLE askdb_app LOGIN PASSWORD 'askdb_app_dev';

-- ---------------------------------------------------------------------------
-- askdb_readonly: solo puede leer el esquema retail
-- ---------------------------------------------------------------------------

REVOKE ALL ON SCHEMA public FROM askdb_readonly;
GRANT CONNECT ON DATABASE askdb TO askdb_readonly;
GRANT USAGE ON SCHEMA retail TO askdb_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA retail TO askdb_readonly;
ALTER DEFAULT PRIVILEGES IN SCHEMA retail GRANT SELECT ON TABLES TO askdb_readonly;

ALTER ROLE askdb_readonly SET default_transaction_read_only = on;
ALTER ROLE askdb_readonly SET statement_timeout = '5s';
ALTER ROLE askdb_readonly SET idle_in_transaction_session_timeout = '10s';

-- ---------------------------------------------------------------------------
-- askdb_app: lectura y escritura únicamente del esquema app (historial)
-- ---------------------------------------------------------------------------

REVOKE ALL ON SCHEMA public FROM askdb_app;
GRANT CONNECT ON DATABASE askdb TO askdb_app;
GRANT USAGE ON SCHEMA app TO askdb_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA app TO askdb_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA app TO askdb_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA app
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO askdb_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA app
  GRANT USAGE, SELECT ON SEQUENCES TO askdb_app;
