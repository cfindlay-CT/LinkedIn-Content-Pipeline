import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

const PREDEFINED_TOPICS = [
  'What is an Azure Function and why should your business care?',
  '5 business problems you can solve with a single Azure Function',
  'Azure Functions vs. a full backend — when you don\'t need the whole thing',
  'How I estimate and scope a small Azure project',
  'Here\'s a real automation I built with an Azure Function',
  'How I set up a scheduled report emailer in Azure for under $10/month',
  'Why I host and maintain the Azure projects I build',
  'What happens after launch? My Azure project handoff process',
  'Most small businesses are over-engineering their backend — here\'s what I\'d do instead',
  'I turned a client\'s $500/month AWS bill into $20/month with Azure Functions',
]

export default function Home() {
  const [selectedTopic, setSelectedTopic] = useState('')
  const [customTopic, setCustomTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const activeTopic = customTopic.trim() || selectedTopic

  async function handleGenerate() {
    if (!activeTopic) return
    setLoading(true)
    setError('')
    try {
      const base = import.meta.env.VITE_API_BASE_URL || ''
      const res = await axios.post(`${base}/api/generate_draft`, { topic: activeTopic })
      navigate('/draft', { state: { draft: res.data.draft, topic: activeTopic } })
    } catch (err) {
      const detail = err.response?.data?.detail || err.response?.data?.error
      setError(detail || 'Failed to generate draft. Check that the backend is running.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold mb-1">What do you want to post about?</h1>
      <p className="text-gray-400 mb-8 text-sm">Pick a topic or write your own.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        {PREDEFINED_TOPICS.map((topic) => (
          <button
            key={topic}
            onClick={() => { setSelectedTopic(topic); setCustomTopic('') }}
            className={`text-left px-4 py-3 rounded-lg border text-sm transition-colors ${
              selectedTopic === topic && !customTopic
                ? 'border-blue-500 bg-blue-500/10 text-white'
                : 'border-gray-700 bg-gray-900 text-gray-300 hover:border-gray-500 hover:text-white'
            }`}
          >
            {topic}
          </button>
        ))}
      </div>

      <div className="mb-6">
        <label className="block text-sm text-gray-400 mb-2">Or enter a custom topic</label>
        <input
          type="text"
          value={customTopic}
          onChange={(e) => { setCustomTopic(e.target.value); setSelectedTopic('') }}
          placeholder="e.g. How I automated my client's invoicing with Azure"
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
        />
      </div>

      {error && (
        <p className="text-red-400 text-sm mb-4 bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-3">
          {error}
        </p>
      )}

      <button
        onClick={handleGenerate}
        disabled={!activeTopic || loading}
        className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
            Generating…
          </>
        ) : 'Generate Post'}
      </button>
    </div>
  )
}
