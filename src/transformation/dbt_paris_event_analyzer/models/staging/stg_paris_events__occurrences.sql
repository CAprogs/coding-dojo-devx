-- One row per time slot. The API sends `<start>_<end>` pairs separated by `;`.
-- The source offsets are one hour off the schedule shown on paris.fr, hence the Europe/London conversion.
WITH slots AS (
    SELECT
        id AS event_id,
        unnest(string_split(occurrences, ';')) AS slot
    FROM {{ ref('raw_events') }}
    WHERE occurrences IS NOT NULL
)

SELECT
    event_id,
    timezone('Europe/London', split_part(slot, '_', 1)::TIMESTAMPTZ) AS starts_at,
    timezone('Europe/London', split_part(slot, '_', 2)::TIMESTAMPTZ) AS ends_at
FROM slots
WHERE slot != ''
