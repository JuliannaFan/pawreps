// Private pilot only. All amounts represent points in a simulated team pool.
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, randomInt } from 'node:crypto'
const token = () => randomBytes(16).toString('hex')
const movement = new Map([
  ['squat', 5],
  ['jack', 8],
  ['raise', 6],
])
const check = (ok, message) => {
  if (!ok) throw new Error(message)
}
export function rooms(path = ':memory:', clock = Date.now) {
  const db = new DatabaseSync(path)
  db.exec(`PRAGMA busy_timeout=2000;
 CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY, expires INTEGER, budget INTEGER);
 CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY, room TEXT, member TEXT, started INTEGER, exercise TEXT, hand TEXT, cue INTEGER, status TEXT, day TEXT);
 CREATE INDEX IF NOT EXISTS by_member ON tickets(room,member,started);
 CREATE INDEX IF NOT EXISTS by_room ON tickets(room,status);`)
  const one = (sql, ...a) => db.prepare(sql).get(...a)
  const run = (sql, ...a) => db.prepare(sql).run(...a)
  function dispatch(action, b, member) {
    const now = clock(),
      day = new Date(now).toISOString().slice(0, 10)
    run('DELETE FROM tickets WHERE room IN (SELECT id FROM rooms WHERE expires<=?)', now)
    run('DELETE FROM rooms WHERE expires<=?', now)
    if (action === 'create') {
      check(one('SELECT count(*) AS n FROM rooms').n < 200, 'Room limit reached')
      const room = token()
      run('INSERT INTO rooms VALUES (?,?,?)', room, now + 7 * 86400000, 20)
      return { room }
    }
    const room = b.room
    check(typeof room === 'string' && /^[0-9a-f]{32}$/.test(room), 'Invalid room')
    const config = one('SELECT * FROM rooms WHERE id=?', room)
    check(config, 'Room missing or expired')
    const count = () => one("SELECT count(*) AS n FROM tickets WHERE room=? AND status='pass'", room).n
    const today = () =>
      one(
        "SELECT count(*) AS n FROM tickets WHERE room=? AND member=? AND status='pass' AND day=?",
        room,
        member,
        day,
      ).n
    run(
      "UPDATE tickets SET status='expired' WHERE room=? AND status='open' AND started<?",
      room,
      now - 180000,
    )
    if (action === 'board') {
      const totals = db
        .prepare('SELECT status,count(*) AS n FROM tickets WHERE room=? GROUP BY status')
        .all(room)
      const board = db
        .prepare(
          "SELECT member,count(*) AS n FROM tickets WHERE room=? AND status='pass' GROUP BY member ORDER BY n DESC,member",
        )
        .all(room)
      return {
        budget: config.budget,
        left: config.budget - count(),
        expires: config.expires,
        totals: Object.fromEntries(totals.map((t) => [t.status, t.n])),
        board: board.map((t) => ({
          alias: 'Buddy ' + t.member.slice(0, 6),
          points: t.n,
          me: t.member === member,
        })),
      }
    }
    check(action === 'start' || action === 'finish', 'Unknown action')
    if (action === 'start') {
      check(movement.has(b.exercise), 'Choose a movement')
      check(today() < 5, 'Daily limit reached')
      check(count() < config.budget, 'Team goal met')
      check(
        one(
          'SELECT count(*) AS n FROM tickets WHERE room=? AND member=? AND started>?',
          room,
          member,
          now - 3600000,
        ).n < 12,
        'Hourly limit reached',
      )
      check(
        !one("SELECT 1 FROM tickets WHERE room=? AND member=? AND status='open'", room, member),
        'A round is already open. Retry in three minutes.',
      )
      const id = token(),
        hand = ['left', 'right', 'both'][randomInt(3)],
        cue = randomInt(18, 36)
      run(
        'INSERT INTO tickets VALUES (?,?,?,?,?,?,?,?,?)',
        id,
        room,
        member,
        now,
        b.exercise,
        hand,
        cue,
        'open',
        day,
      )
      return { id, hand, cue }
    }
    check(typeof b.id === 'string', 'Invalid round')
    const ticket = one(
      "SELECT * FROM tickets WHERE id=? AND room=? AND member=? AND status='open'",
      b.id,
      room,
      member,
    )
    check(ticket, 'Round already used, expired or unknown')
    const valid =
      now - ticket.started >= 59950 &&
      now - ticket.started <= 180000 &&
      b.source === 'camera' &&
      b.hand === ticket.hand &&
      b.cue === ticket.cue &&
      b.passedCue === true &&
      Number.isInteger(b.reps) &&
      b.reps >= movement.get(ticket.exercise) &&
      b.reps <= 190 &&
      Number.isFinite(b.visibility) &&
      b.visibility >= 0.5 &&
      b.visibility <= 1 &&
      Number.isFinite(b.score) &&
      b.score >= 0 &&
      b.score <= 1 &&
      b.finished === true
    const status =
      !valid || b.score < 0.41
        ? 'reject'
        : b.score < 0.51
          ? 'review'
          : today() >= 5 || count() >= config.budget
            ? 'capped'
            : 'pass'
    run('UPDATE tickets SET status=?, day=? WHERE id=?', status, day, ticket.id)
    return { status, left: config.budget - count() }
  }
  return {
    close: () => db.close(),
    call(action, body, member) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const result = dispatch(action, body, member)
        db.exec('COMMIT')
        return result
      } catch (err) {
        db.exec('ROLLBACK')
        throw err
      }
    },
  }
}
