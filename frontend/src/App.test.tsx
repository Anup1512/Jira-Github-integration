import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { fetchStoryById, generateTests } from './api'
import type { GenerateResponse } from './types'

vi.mock('./api', () => ({
  fetchStoryById: vi.fn(),
  generateTests: vi.fn()
}))

const generatedResponse: GenerateResponse = {
  cases: [],
  promptTokens: 1,
  completionTokens: 1
}

describe('Summary field', () => {
  afterEach(cleanup)

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(generateTests).mockResolvedValue(generatedResponse)
  })

  it('is optional and appears between Story Title and Description', () => {
    render(<App />)

    const summary = screen.getByLabelText('Summary') as HTMLTextAreaElement
    const labels = Array.from(document.querySelectorAll('label')).map(label => label.htmlFor)

    expect(summary.required).toBe(false)
    expect(summary.placeholder).toBe('Short summary of the story (optional)...')
    expect(labels.indexOf('summary')).toBe(labels.indexOf('storyTitle') + 1)
    expect(labels.indexOf('description')).toBe(labels.indexOf('summary') + 1)
  })

  it('sends a populated summary with the existing required fields', async () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText(/Story Title/), { target: { value: 'Sign in' } })
    fireEvent.change(screen.getByLabelText('Summary'), { target: { value: 'Authentication flow' } })
    fireEvent.change(screen.getByLabelText(/Acceptance Criteria/), {
      target: { value: 'A valid user can sign in.' }
    })
    fireEvent.click(screen.getByRole('button', { name: /Generate Test Cases/ }))

    await waitFor(() => {
      expect(generateTests).toHaveBeenCalledWith({
        storyTitle: 'Sign in',
        summary: 'Authentication flow',
        acceptanceCriteria: 'A valid user can sign in.',
        description: '',
        additionalInfo: ''
      })
    })
  })

  it('allows submission without a summary and still loads Jira stories', async () => {
    vi.mocked(fetchStoryById).mockResolvedValue({
      storyId: 'AS-11',
      storyTitle: 'Add a Summary field',
      description: 'Description',
      acceptanceCriteria: 'Acceptance criteria',
      additionalInfo: 'Status: To Do'
    })
    render(<App />)

    fireEvent.change(screen.getByLabelText('Story ID'), { target: { value: 'AS-11' } })
    fireEvent.click(screen.getByRole('button', { name: 'Fetch' }))
    await waitFor(() => {
      expect((screen.getByLabelText(/Story Title/) as HTMLInputElement).value).toBe('Add a Summary field')
      expect((screen.getByLabelText('Summary') as HTMLTextAreaElement).value).toBe('')
    })

    fireEvent.click(screen.getByRole('button', { name: /Generate Test Cases/ }))
    await waitFor(() => {
      expect(generateTests).toHaveBeenCalledWith({
        storyTitle: 'Add a Summary field',
        summary: '',
        acceptanceCriteria: 'Acceptance criteria',
        description: 'Description',
        additionalInfo: 'Status: To Do'
      })
    })
  })
})
