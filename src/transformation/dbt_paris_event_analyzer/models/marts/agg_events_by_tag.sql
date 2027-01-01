-- Number of current events per tag.
WITH exploded AS (
    SELECT unnest(string_split(tags, ';')) AS raw_tag
    FROM {{ ref('dim_events') }}
    WHERE tags IS NOT NULL
)

SELECT
    trim(raw_tag) AS tag,
    count(*) AS nb_events
FROM exploded
WHERE trim(raw_tag) != ''
GROUP BY ALL
ORDER BY nb_events DESC, tag ASC
