-- up
CREATE TABLE slots (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 2 AND 6),
  time time without time zone NOT NULL,
  capacity integer NOT NULL DEFAULT 10 CHECK (capacity BETWEEN 0 AND 1000),
  UNIQUE (weekday, time)
);

INSERT INTO slots (weekday, time)
SELECT day_number, service_time
FROM generate_series(2, 6) AS days(day_number)
CROSS JOIN unnest(ARRAY[
  TIME '12:00', TIME '12:30', TIME '13:00', TIME '13:30',
  TIME '19:30', TIME '20:00', TIME '20:30', TIME '21:00'
]) AS hours(service_time);

-- down
-- Dropping the table permanently deletes the configured capacities.
DROP TABLE slots;
