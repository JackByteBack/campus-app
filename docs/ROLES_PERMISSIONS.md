# Roles and permissions

Hierarchy: Department > Year > Division (A, B) > Batch (A1, A2, A3)

| Action                       | Student | CR | Lecturer | Practical lecturer | Admin |
|------------------------------|:------:|:--:|:--------:|:------------------:|:-----:|
| View own timetable           |   Y    | Y  |    Y     |         Y          |   Y   |
| Post theory timetable change |        |    |    Y     |                    |   Y   |
| Post practical change        |        |    |          |   Y (own batches)  |   Y   |
| Upload notes                 |   Y    | Y  |    Y     |         Y          |   Y   |
| Approve uploads              |        | Y  |    Y     |         Y          |   Y   |
| Ask doubt                    |   Y    | Y  |          |                    |       |
| Answer doubt                 |        |    |    Y     |         Y          |       |
| Create print request         | Leader | Y  |          |                    |       |
| Confirm payments             | Leader/Collector | Y |  |                    |       |
| Create divisions/batches     |        |    |          |                    |   Y   |
| Assign lecturers             |        |    |          |                    |   Y   |

## Timetable visibility rule
A student sees a slot when `batch_id IS NULL` (theory, whole division) or `batch_id = student.batch_id` (practical).

## Enforcement
Rules live in Row Level Security policies (supabase/policies.sql), not only in the UI.
