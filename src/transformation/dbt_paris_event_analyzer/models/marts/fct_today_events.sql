-- One row per event happening today.
SELECT
    event_id,
    title,
    lead_text,
    audience,
    price_type,
    price_detail,
    tags,
    "url",
    full_address,
    latitude,
    longitude,
    is_accessible,
    next_start_at,
    date_end,
    rank
FROM {{ ref('dim_events') }}
WHERE is_happening_today
ORDER BY rank DESC
