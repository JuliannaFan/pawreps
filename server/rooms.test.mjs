import test from 'node:test'
import assert from 'node:assert/strict'
import { rooms } from './rooms.mjs'
function fixture() {
  let t = 0
  const db = rooms(':memory:', () => t)
  const { room } = db.call('create', {}, 'a')
  const call = (action, member, data = {}) => db.call(action, { room, ...data }, member)
  const begin = (who) => call('start', who, { exercise: 'raise' })
  const end = (who, ticket, patch = {}) =>
    call('finish', who, {
      ...ticket,
      source: 'camera',
      passedCue: true,
      reps: 7,
      visibility: 0.9,
      score: 0.9,
      finished: true,
      ...patch,
    }).status
  return {
    call,
    begin,
    end,
    advance: (ms = 60000) => {
      t += ms
    },
  }
}
test('Tickets are bound to one member, one set and server time', () => {
  const { begin, end, advance, call } = fixture()
  const a = begin('a')
  assert.throws(() => begin('a'))
  assert.throws(() => end('b', a))
  assert.equal(end('a', a), 'reject')
  const b = begin('b')
  advance()
  assert.equal(end('b', b), 'pass')
  assert.throws(() => end('b', b))
  assert.equal(call('board', 'a').left, 19)
  advance(8 * 86400000)
  assert.throws(() => call('board', 'a'))
})
test('Hold, reject, source gates and expiry', () => {
  const { begin, end, advance } = fixture()
  for (const patch of [
    { source: 'trace' },
    { passedCue: false },
    { visibility: 0.2 },
    { cue: -1 },
    { finished: false },
    { reps: 5 },
    { score: 0.39 },
    { score: 2 },
  ]) {
    const a = begin('a')
    advance()
    assert.equal(end('a', a, patch), 'reject')
  }
  const b = begin('b')
  advance()
  assert.equal(end('b', b, { score: 0.48 }), 'review')
  const c = begin('c')
  advance(181000)
  assert.throws(() => end('c', c))
})
test('Daily limit and shared cap include concurrent rounds', () => {
  const { begin, end, advance, call } = fixture()
  const last = begin('last')
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 5; j++) {
      const a = begin('user' + i)
      const other = i === 3 && j === 4 ? begin('other') : null
      advance()
      assert.equal(end('user' + i, a), 'pass')
      if (other) assert.equal(end('other', other), 'capped')
    }
    assert.throws(() => begin('user' + i))
  }
  assert.equal(call('board', 'z').board.length, 4)
  assert.equal(call('board', 'z').left, 0)
  assert.throws(() => begin('new'))
})
