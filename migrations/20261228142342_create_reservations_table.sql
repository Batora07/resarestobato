-- up
CREATE TABLE reservations (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slot_id integer NOT NULL REFERENCES slots(id),
  date date NOT NULL,
  party_size integer NOT NULL CHECK (party_size > 0),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  email text,
  phone text NOT NULL CHECK (length(phone) BETWEEN 6 AND 30),
  note text CHECK (length(note) <= 500),
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled','arrived','no_show')),
  source text NOT NULL CHECK (source IN ('online','phone')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (source <> 'online' OR (email IS NOT NULL AND party_size <= 8))
);
CREATE INDEX reservations_date_slot ON reservations (date, slot_id);
CREATE INDEX reservations_email_date ON reservations (email, date) WHERE status = 'confirmed';

-- down
-- Dropping this table permanently deletes every reservation.
DROP TABLE reservations;
