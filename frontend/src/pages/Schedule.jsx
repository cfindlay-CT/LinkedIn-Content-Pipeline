import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import axios from 'axios'

const DEFAULT_FIRST_COMMENT = 'Full details + portfolio: https://www.clintonfindlay.com'

export default function Schedule() {
  const location = useLocation()
  const draft = location.state?.draft || ''

  const [firstComment, setFirstComment] = useState(DEFAULT_FIRST_COMMENT)
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState('')
  const [postId, setPostId] = useState('')

  async function handlePostNow() {
    setPosting(true)
    setError('')
    try {
      const base = import.meta.env.VITE_API_BASE_URL || ''
      const res = await axios.post(`${base}/api/publish_post`, {
        post_text: draft,
        first_comment: firstComment,
      })
      setPostId(res.data.post_id)
    } catch (err) {
      setError(
        err.response?.data?.error || 'Failed to publish. Check that the backend is running.'
      )
    } finally {
      setPosting(false)
    }
  }

  if (postId) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 text-center">
        <div className="text-4xl mb-4">🎉</div>
        <h1 className="text-2xl font-bold mb-2">Post published!</h1>
        <p className="text-gray-400 mb-6">Your post is now live on LinkedIn.</p>
        <a
          href="https://www.linkedin.com/feed/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 font-medium transition-colors"
        >
          View on LinkedIn
        </a>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold mb-1">Ready to publish</h1>
      <p className="text-gray-400 text-sm mb-8">Review your post one final time before it goes live.</p>

      <div className="mb-6">
        <label className="block text-sm text-gray-400 mb-2">Post preview</label>
        <div className="bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-sm text-gray-200 whitespace-pre-wrap leading-relaxed">
          {draft || <span className="text-gray-500">No draft — go back and generate a post first.</span>}
        </div>
      </div>

      <div className="mb-8">
        <label className="block text-sm text-gray-400 mb-2">First comment</label>
        <input
          type="text"
          value={firstComment}
          onChange={(e) => setFirstComment(e.target.value)}
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
        />
        <p className="text-xs text-gray-500 mt-1">Leave blank to skip the first comment.</p>
      </div>

      {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

      <button
        onClick={handlePostNow}
        disabled={!draft || posting}
        className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors"
      >
        {posting ? 'Publishing…' : 'Post Now'}
      </button>
    </div>
  )
}
