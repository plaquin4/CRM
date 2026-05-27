import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { todayISO } from '../lib/helpers'

function Icon({ name }) {
  const common = 'w-5 h-5'
  switch (name) {
    case 'home':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 12 12 3l9 9" /><path d="M5 10v10h14V10" />
        </svg>
      )
    case 'people':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="9" cy="8" r="3" /><path d="M3 20c0-3 3-5 6-5s6 2 6 5" />
          <circle cx="17" cy="9" r="2.5" /><path d="M15 20c0-2 2-4 5-4" />
        </svg>
      )
    case 'mail':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" />
        </svg>
      )
    case 'logout':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" />
        </svg>
      )
    default:
      return null
  }
}

export default function Layout() {
  const { signOut, user } = useAuth()
  const navigate = useNavigate()
  const [todayCount, setTodayCount] = useState(0)

  async function fetchTodayCount() {
    const { count } = await supabase
      .from('contacts')
      .select('*', { count: 'exact', head: true })
      .eq('is_archived', false)
      .or(`next_follow_up.lte.${todayISO()},next_follow_up.is.null`)
    setTodayCount(count ?? 0)
  }

  useEffect(() => {
    fetchTodayCount()
    const id = setInterval(fetchTodayCount, 60000)
    return () => clearInterval(id)
  }, [])

  // refresh whenever the URL changes
  useEffect(() => {
    const handler = () => fetchTodayCount()
    window.addEventListener('hashchange', handler)
    return () => window.removeEventListener('hashchange', handler)
  }, [])

  async function handleSignOut() {
    await signOut()
    navigate('/')
  }

  const navItems = [
    { to: '/', label: 'Today', icon: 'home', badge: todayCount, end: true },
    { to: '/contacts', label: 'Contacts', icon: 'people' },
    { to: '/templates', label: 'Templates', icon: 'mail' },
  ]

  return (
    <div className="min-h-screen md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-56 md:flex-col md:border-r md:border-gray-800 md:bg-bg-surface">
        <div className="px-5 py-4 border-b border-gray-800">
          <div className="font-semibold">Outreach Tracker</div>
          <div className="text-xs text-gray-500 truncate">{user?.email}</div>
        </div>
        <nav className="flex-1 px-2 py-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 px-3 py-2 rounded-md ${
                  isActive ? 'bg-bg-elevated text-white' : 'text-gray-300 hover:bg-bg-elevated'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon name={item.icon} />
                {item.label}
              </span>
              {item.badge ? (
                <span className="text-xs bg-accent text-black rounded-full px-2 py-0.5 font-medium">
                  {item.badge}
                </span>
              ) : null}
            </NavLink>
          ))}
        </nav>
        <button onClick={handleSignOut} className="m-2 btn btn-ghost justify-start">
          <Icon name="logout" /> Sign out
        </button>
      </aside>

      {/* Main content */}
      <main className="flex-1 pb-20 md:pb-6 md:px-6 md:py-6">
        <div className="max-w-3xl mx-auto px-4 py-4 md:px-0 md:py-0">
          <Outlet context={{ refreshTodayCount: fetchTodayCount }} />
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-bg-surface border-t border-gray-800 flex z-30">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center py-2 min-h-[56px] relative ${
                isActive ? 'text-accent' : 'text-gray-400'
              }`
            }
          >
            <Icon name={item.icon} />
            <span className="text-xs mt-1">{item.label}</span>
            {item.badge ? (
              <span className="absolute top-1 right-[28%] text-[10px] bg-accent text-black rounded-full px-1.5 py-0.5 font-medium">
                {item.badge}
              </span>
            ) : null}
          </NavLink>
        ))}
        <button
          onClick={handleSignOut}
          className="flex-1 flex flex-col items-center justify-center py-2 text-gray-400"
        >
          <Icon name="logout" />
          <span className="text-xs mt-1">Sign out</span>
        </button>
      </nav>
    </div>
  )
}
