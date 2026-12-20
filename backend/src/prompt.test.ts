import assert from 'node:assert/strict'
import test from 'node:test'
import { buildPrompt } from './prompt'
import { GenerateRequestSchema } from './schemas'

const legacyRequest = {
  storyTitle: 'Sign in',
  acceptanceCriteria: 'A valid user can sign in.'
}

test('request schema remains compatible when summary is omitted', () => {
  const result = GenerateRequestSchema.safeParse(legacyRequest)

  assert.equal(result.success, true)
  if (result.success) {
    assert.equal('summary' in result.data, false)
  }
})

test('prompt includes a non-empty Summary section', () => {
  const prompt = buildPrompt({ ...legacyRequest, summary: 'Authentication flow' })

  assert.match(prompt, /Summary:\nAuthentication flow/)
})

test('prompt omits empty or whitespace-only summaries', () => {
  const originalPrompt = buildPrompt(legacyRequest)

  assert.equal(buildPrompt({ ...legacyRequest, summary: '' }), originalPrompt)
  assert.equal(buildPrompt({ ...legacyRequest, summary: '   ' }), originalPrompt)
})
