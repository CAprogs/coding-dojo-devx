# Business rules

Source of truth for the DataNova product rules, agreed in the Canvas workshop. Each rule is testable.

## Glossary

| Term | Definition |
|---|---|
| Event | One entry of Que Faire à Paris, identified by `event_id`. |
| Template | Events sharing the same page model, identified by `template_id`. |
| Time slot | One dated occurrence of an event, with a start and an end. |
| Ongoing event | An event with a date range and no time slot, such as an exhibition. |
| Current event | An event whose end date is not past. |

## Rules

| Id | Rule | Story | Model |
|---|---|---|---|
| BR-1 | Only current events are shown. | DN-1 | `dim_events` |
| BR-2 | An address is `<street> <postal code>` only when both are present and not blank. | DN-2 | `dim_events` |
| BR-3 | Without an address, latitude and longitude are empty: no map pin. | DN-2 | `dim_events` |
| BR-4 | An event with time slots happens today if one of its upcoming slots starts today. | DN-3 | `int_event_schedule` |
| BR-5 | An ongoing event happens today if today is between its start and end dates. | DN-3 | `dim_events` |
| BR-6 | An event is accessible if it declares at least one accessibility feature. | DN-6 | `dim_events` |
| BR-7 | Descriptions and price details are plain text: third-party HTML is never passed on. | DN-5 | `stg_paris_events__events` |

## Edge cases

| Case | Sample row | Expected |
|---|---|---|
| Postal code without street nor venue name | `sample-007` | no address, no pin |
| Venue name without street nor postal code | `sample-008` | no address, no pin |
| Ongoing exhibition | `sample-010` to `sample-012` | happens today |
| Exhibition that starts later | `sample-013` | does not happen today |
