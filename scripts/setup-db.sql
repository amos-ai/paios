-- Creates the application role and both databases. Run once, through setup-db.sh.
\getenv app_password DB_PASSWORD
CREATE ROLE paios LOGIN PASSWORD :'app_password';
CREATE DATABASE paios OWNER paios;
CREATE DATABASE paios_test OWNER paios;
