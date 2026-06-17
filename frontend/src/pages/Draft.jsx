import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'

export default function Draft() {
  const location = useLocation()
  const navigate = useNavigate()

  const [draft, setDraft] = useState(location.state?.draft || '')
  const [topic] = useState(location.state?.topic || '')
  const [revisionNotes, setRevisionNotes] = useState('')
  const [revising, setRevising] = useState(false)
  const [revisionError, setRevisionError] = useState('')

  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0

  async function handleRevise() {
    if (!revisionNotes.trim()) return
    setRevising(true)
    setRevisionError('')
    try {
      const base = import.meta.env.VITE_API_BASE_URL || ''
      const res = await axios.post(`${base}/api/generate_draft`, {
        topic,
        previous_draft: draft,
        revision_notes: revisionNotes,
      })
      setDraft(res.data.draft)
      setRevisionNotes('')
    } catch {
      setRevisionError('Revision failed. Check that the backend is running.')
    } finally {
      setRevising(false)
    }
  }

  function handleApprove() {
    navigate('/schedule', { state: { draft } })
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold mb-1">Review your draft</h1>
      {topic && <p className="text-gray-400 text-sm mb-6 truncate">Topic: {topic}</p>}

      <div className="relative mb-2">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={14}
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-sm text-white leading-relaxed focus:outline-none focus:border-blue-500 resize-none"
        />
      </div>
      <p className="text-xs text-gray-500 mb-8 text-right">{wordCount} words</p>

      <div className="border border-gray-800 rounded-lg p-4 mb-6">
        <h2 className="text-sm font-semibold text-gray-300 mb-3">Request a revision</h2>
        <textarea
          value={revisionNotes}
          onChange={(e) => setRevisionNotes(e.target.value)}
          placeholder="e.g. Make it shorter, add a hook at the start, less formal tone"
          rows={3}
          className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none mb-3"
        />
        {revisionError && <p className="text-red-400 text-xs mb-2">{revisionError}</p>}
        <button
          onClick={handleRevise}
          disabled={!revisionNotes.trim() || revising}
          className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium transition-colors"
        >
          {revising ? 'Revising…' : 'Revise'}
        </button>
      </div>

      <button
        onClick={handleApprove}
        disabled={!draft.trim()}
        className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors"
      >
        Approve &amp; Continue
      </button>
    </div>
  )
}
