-- One row per current event (not ended), ready for the app.
WITH events AS (
    SELECT *
    FROM {{ ref('stg_paris_events__events') }}
    WHERE NOT coalesce(date_end < current_localtimestamp(), FALSE)
),

schedule AS (
    SELECT *
    FROM {{ ref('int_event_schedule') }}
)

SELECT
    e.event_id,
    e.template_id,
    e.title,
    e.lead_text,
    e."description",
    e."url",
    e.audience,
    e.price_type,
    e.price_detail,
    e.tags,
    e.date_start,
    e.date_end,
    concat(e.address_street, ' ', e.address_zipcode) AS full_address,
    e.latitude,
    e.longitude,
    (e.is_pmr_accessible OR e.is_blind_accessible OR e.is_deaf_accessible OR e.has_sign_language OR e.is_mental_accessible) AS is_accessible,
    coalesce(s.nb_next_occurrences, 0) AS nb_next_occurrences,
    s.next_start_at,
    coalesce(s.has_occurrence_today, FALSE) AS is_happening_today,
    e.cover_url,
    e.booking_url,
    e.rank
FROM events AS e
LEFT JOIN schedule AS s
    ON e.event_id = s.event_id
