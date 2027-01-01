-- Current events per Paris arrondissement, read from the postal code that ends the address.
WITH events AS (
    SELECT
        is_happening_today,
        right(full_address, 5) AS zipcode
    FROM {{ ref('dim_events') }}
),

located AS (
    SELECT
        is_happening_today,
        CASE
            WHEN zipcode IS NULL THEN 'unknown'
            -- The 16th arrondissement has a second postal code
            WHEN zipcode = '75116' THEN '16'
            WHEN zipcode BETWEEN '75001' AND '75020' THEN right(zipcode, 2)::INTEGER::VARCHAR
            ELSE 'outside Paris'
        END AS arrondissement
    FROM events
)

SELECT
    arrondissement,
    count(*) AS nb_events,
    count(*) FILTER (WHERE is_happening_today) AS nb_today
FROM located
GROUP BY arrondissement
ORDER BY nb_events DESC, arrondissement ASC
