-- up
ALTER TABLE reservations ADD COLUMN cancel_token_hash text UNIQUE;

-- down
ALTER TABLE reservations DROP COLUMN cancel_token_hash;
