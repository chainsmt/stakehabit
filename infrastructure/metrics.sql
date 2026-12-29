-- Pilot metrics from section 12 of the PRD.
-- Usage: psql "$DATABASE_URL" -f infrastructure/metrics.sql
\pset null '-'

WITH
showcase AS (
  SELECT * FROM challenges
  WHERE description = 'Two scripted players. Each day lasts 20 seconds.'
),
-- Practice rounds are against our own account, not a friend, and the demo has
-- scripted players.
real AS (
  SELECT * FROM challenges c WHERE c.id NOT IN (SELECT id FROM showcase) AND NOT EXISTS (
    SELECT 1 FROM challenge_participants p
    JOIN wallets w ON w.user_id = p.user_id
    WHERE p.challenge_id = c.id AND w.credential_id = 'practice-opponent'
  )
),
started AS (SELECT * FROM real WHERE status <> 'draft'),
creators AS (
  SELECT p.user_id, count(*) AS created
  FROM started c
  JOIN challenge_participants p ON p.challenge_id = c.id AND p.role = 'creator'
  GROUP BY p.user_id
),
-- Days of settled challenges, two rows per day. A missing row means that the
-- day was never closed.
settled_days AS (
  SELECT d.measured_value, d.submitted_at
  FROM real c
  JOIN challenge_participants p ON p.challenge_id = c.id
  CROSS JOIN LATERAL generate_series(0, c.duration_days - 1) AS day
  LEFT JOIN daily_checkins d
    ON d.challenge_id = c.id AND d.user_id = p.user_id AND d.day_index = day
  WHERE c.status = 'settled'
),
metrics (position, metric, part, total) AS (
  SELECT 1, 'Wallet creation (sponsored deployments that succeeded)',
    count(*) FILTER (WHERE succeeded), count(*)
  FROM relay_requests WHERE name = 'deploy_wallet'
  UNION ALL
  SELECT 2, 'Challenge creation (users who created one)',
    (SELECT count(*) FROM creators), (SELECT count(*) FROM users WHERE id NOT IN (
      SELECT user_id FROM challenge_participants
      WHERE challenge_id IN (SELECT id FROM showcase)))
  UNION ALL
  SELECT 3, 'Challenge activation (created challenges that were joined)',
    count(*) FILTER (WHERE status IN ('active', 'settled')), count(*)
  FROM started
  UNION ALL
  SELECT 4, 'Challenge completion (joined challenges that are settled)',
    count(*) FILTER (WHERE status = 'settled'),
    count(*) FILTER (WHERE status IN ('active', 'settled'))
  FROM started
  UNION ALL
  SELECT 5, 'Daily check-in (days with a reported number)',
    count(measured_value), count(*)
  FROM settled_days
  UNION ALL
  SELECT 6, 'Repeat challenge (creators with more than one)',
    count(*) FILTER (WHERE created > 1), count(*)
  FROM creators
  UNION ALL
  SELECT 7, 'Settlement (finished more than 24 hours ago and settled)',
    count(*) FILTER (WHERE status = 'settled'), count(*)
  FROM started WHERE end_at < now() - interval '24 hours'
  UNION ALL
  SELECT 8, 'Verification failure (days without a result on Stellar)',
    count(*) FILTER (WHERE submitted_at IS NULL), count(*)
  FROM settled_days
)
SELECT metric, part, total, round(100.0 * part / nullif(total, 0), 1) AS percent
FROM metrics
ORDER BY position;
