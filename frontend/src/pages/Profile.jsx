import { useState, useEffect } from 'react'
import { getProfile, saveProfile } from '../services/api'

// A reusable label + input pair so we don't repeat Tailwind classes 20 times
function Field({ label, name, value, onChange, type = 'text', hint }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
      {hint && <p className="text-xs text-gray-500 mb-1">{hint}</p>}
      <input
        type={type}
        name={name}
        value={value || ''}
        onChange={onChange}
        className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
      />
    </div>
  )
}

// Same but for a <textarea> (multi-line text)
function TextArea({ label, name, value, onChange, hint }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
      {hint && <p className="text-xs text-gray-500 mb-1">{hint}</p>}
      <textarea
        name={name}
        value={value || ''}
        onChange={onChange}
        rows={3}
        className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 resize-none"
      />
    </div>
  )
}

// A section wrapper — just a heading + card box
function Section({ title, children }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-blue-400">{title}</h2>
      {children}
    </div>
  )
}

export default function Profile() {
  // profile holds the current form values.
  // Every keystroke calls handleChange which updates this state,
  // which re-renders the inputs — this is "controlled components" in React.
  const [profile, setProfile] = useState({})
  const [status, setStatus] = useState(null) // null | 'saving' | 'saved' | 'error'

  // useEffect with an empty [] runs exactly once when this page mounts.
  // We load the profile from the backend and put it into state so the form fills in.
  useEffect(() => {
    getProfile()
      .then(res => setProfile(res.data))
      .catch(() => setStatus('error'))
  }, [])

  // Every input calls this. e.target.name matches the `name` prop on each field,
  // and we spread the old profile so we only update the one field that changed.
  function handleChange(e) {
    setProfile(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function handleSave() {
    setStatus('saving')
    saveProfile(profile)
      .then(() => {
        setStatus('saved')
        setTimeout(() => setStatus(null), 3000)
      })
      .catch(() => setStatus('error'))
  }

  return (
    <div className="max-w-2xl mx-auto py-10 px-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Voice Profile</h1>
        <p className="text-sm text-gray-400 mt-1">
          This profile is read by the AI before every post. Keep it accurate.
        </p>
      </div>

      {/* ── SECTION 1: Identity ── */}
      <Section title="Identity">
        <Field label="Name" name="name" value={profile.name} onChange={handleChange} />
        <Field label="Title" name="title" value={profile.title} onChange={handleChange} />
        <Field label="Website URL" name="site_url" value={profile.site_url} onChange={handleChange} />
        <TextArea label="Specialty" name="specialty" value={profile.specialty} onChange={handleChange}
          hint="What you are specifically known for" />
        <TextArea label="Target Audience" name="target_audience" value={profile.target_audience} onChange={handleChange}
          hint="Who reads your posts" />
        <TextArea label="Services" name="services" value={profile.services} onChange={handleChange}
          hint="What you offer and how you deliver it" />
      </Section>

      {/* ── SECTION 2: Writing Style ── */}
      <Section title="Writing Style">
        <Field label="Tone" name="tone" value={profile.tone} onChange={handleChange}
          hint="e.g. casual, professional, direct" />
        <Field label="Humor" name="humor" value={profile.humor} onChange={handleChange}
          hint="e.g. none, light, dry" />
        <Field label="Emoji Use" name="emoji_use" value={profile.emoji_use} onChange={handleChange}
          hint="e.g. none, sparingly, often" />
        <Field label="Sentence Style" name="sentence_style" value={profile.sentence_style} onChange={handleChange}
          hint="e.g. short_punchy, conversational, long_form" />
        <Field label="Target Word Count" name="post_length_words" value={profile.post_length_words} onChange={handleChange}
          type="number" hint="Approximate words per post" />
      </Section>

      {/* ── SECTION 3: Post Structure ── */}
      <Section title="Post Structure">
        <Field label="Include CTA?" name="include_cta" value={profile.include_cta} onChange={handleChange}
          hint="true or false" />
        <Field label="CTA Style" name="cta_style" value={profile.cta_style} onChange={handleChange}
          hint="e.g. rotate, always_comment, always_question" />
        <Field label="Link Placement" name="link_placement" value={profile.link_placement} onChange={handleChange}
          hint="e.g. first_comment, in_post, none" />
      </Section>

      {/* ── SECTION 4: Voice Guardrails ── */}
      <Section title="Voice Guardrails">
        <Field label="Words to Avoid" name="words_to_avoid" value={profile.words_to_avoid} onChange={handleChange}
          hint="Comma-separated: leverage,synergy,utilize" />
        <Field label="Words to Use" name="words_to_use" value={profile.words_to_use} onChange={handleChange}
          hint="Comma-separated phrases that sound like you" />
        <Field label="Topics to Avoid" name="topics_to_avoid" value={profile.topics_to_avoid} onChange={handleChange}
          hint="Leave blank if none" />
      </Section>

      {/* ── SECTION 5: Platform Settings ── */}
      <Section title="Platform Settings">
        <Field label="Default Platform" name="default_platform" value={profile.default_platform} onChange={handleChange}
          hint="e.g. linkedin" />
        <Field label="Hashtag Preference" name="hashtag_preference" value={profile.hashtag_preference} onChange={handleChange}
          hint="e.g. none, 3-5, topic_only" />
      </Section>

      {/* ── Save button + status message ── */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={status === 'saving'}
          className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded transition-colors"
        >
          {status === 'saving' ? 'Saving…' : 'Save Profile'}
        </button>

        {status === 'saved' && (
          <span className="text-green-400 text-sm">Profile saved.</span>
        )}
        {status === 'error' && (
          <span className="text-red-400 text-sm">Something went wrong. Check the console.</span>
        )}
      </div>
    </div>
  )
}
