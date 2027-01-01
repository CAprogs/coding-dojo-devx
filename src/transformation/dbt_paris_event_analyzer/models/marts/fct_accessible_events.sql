-- One row per current event that declares at least one accessibility feature (BR-6).
WITH events AS (
    SELECT *
    FROM {{ ref('dim_events') }}
    WHERE is_accessible
),

features AS (
    SELECT *
    FROM {{ ref('stg_paris_events__events') }}
)

SELECT
    e.event_id,
    e.title,
    e.full_address,
    e.next_start_at,
    e.is_happening_today,
    concat_ws(
        ', ',
        CASE WHEN f.is_pmr_accessible THEN 'reduced mobility' END,
        CASE WHEN f.is_blind_accessible THEN 'blind' END,
        CASE WHEN f.is_deaf_accessible THEN 'deaf' END,
        CASE WHEN f.has_sign_language THEN 'sign language' END,
        CASE WHEN f.is_mental_accessible THEN 'mental' END
    ) AS accessibility_features
FROM events AS e
INNER JOIN features AS f
    ON e.event_id = f.event_id
ORDER BY e.is_happening_today DESC, e.rank DESC
