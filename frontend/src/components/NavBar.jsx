import { NavLink } from 'react-router-dom'

const links = [
  { to: '/', label: 'Home' },
  { to: '/profile', label: 'Profile' },
]

export default function NavBar() {
  return (
    <nav className="border-b border-gray-800 bg-gray-950 px-6 py-3 flex items-center gap-6">
      <span className="text-white font-semibold text-sm tracking-wide mr-4">
        LinkedIn Pipeline
      </span>
      {links.map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `text-sm transition-colors ${
              isActive
                ? 'text-white font-medium border-b-2 border-blue-500 pb-0.5'
                : 'text-gray-400 hover:text-white'
            }`
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
