-- One row per event that has time slots: what is coming next.
WITH slots AS (
    SELECT
        event_id,
        starts_at,
        starts_at > current_localtimestamp() AS is_upcoming
    FROM {{ ref('stg_paris_events__occurrences') }}
)

SELECT
    event_id,
    count(*) AS nb_occurrences,
    count(*) FILTER (WHERE is_upcoming) AS nb_next_occurrences,
    min(starts_at) FILTER (WHERE is_upcoming) AS next_start_at,
    coalesce(bool_or(is_upcoming AND starts_at::DATE = current_date), FALSE) AS has_occurrence_today
FROM slots
GROUP BY event_id
