import assert from 'node:assert/strict'
import test from 'node:test'
import express from 'express'
import { GroqClient } from '../llm/groqClient'
import { generateRouter } from './generate'

async function postGenerate(body: Record<string, string>) {
  const originalGenerateTests = GroqClient.prototype.generateTests
  const originalApiKey = process.env.groq_API_KEY
  let receivedPrompt = ''

  process.env.groq_API_KEY = 'test-key'
  GroqClient.prototype.generateTests = async (_systemPrompt, userPrompt) => {
    receivedPrompt = userPrompt
    return {
      content: JSON.stringify({
        cases: [],
        model: 'test-model',
        promptTokens: 1,
        completionTokens: 1
      }),
      model: 'test-model',
      promptTokens: 1,
      completionTokens: 1
    }
  }

  const app = express()
  app.use(express.json())
  app.use('/api/generate-tests', generateRouter)
  const server = app.listen(0)

  try {
    await new Promise<void>(resolve => server.once('listening', resolve))
    const address = server.address()
    if (!address || typeof address === 'string') {
      throw new Error('Test server did not bind to a TCP port')
    }

    const port = address.port
    const response = await fetch(`http://127.0.0.1:${port}/api/generate-tests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })

    return { status: response.status, receivedPrompt }
  } finally {
    GroqClient.prototype.generateTests = originalGenerateTests
    if (originalApiKey === undefined) {
      delete process.env.groq_API_KEY
    } else {
      process.env.groq_API_KEY = originalApiKey
    }
    await new Promise<void>((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve())
    })
  }
}

test('generate endpoint forwards summary to the AI prompt', async () => {
  const result = await postGenerate({
    storyTitle: 'Sign in',
    summary: 'Authentication flow',
    acceptanceCriteria: 'A valid user can sign in.'
  })

  assert.equal(result.status, 200)
  assert.match(result.receivedPrompt, /Summary:\nAuthentication flow/)
})

test('generate endpoint still accepts a request without summary', async () => {
  const result = await postGenerate({
    storyTitle: 'Sign in',
    acceptanceCriteria: 'A valid user can sign in.'
  })

  assert.equal(result.status, 200)
  assert.doesNotMatch(result.receivedPrompt, /\nSummary:/)
})
