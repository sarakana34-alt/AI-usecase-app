import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useProfile } from '../hooks/useProfile'
import Footer from './Footer'

const navClass = ({ isActive }) =>
  isActive ? 'font-medium text-blue-700' : 'text-gray-700 hover:text-blue-700'

// Header with navigation and the logout button, shown on every logged-in page.
export default function Layout() {
  const { user, signOut } = useAuth()
  const { isManager } = useProfile()
  const navigate = useNavigate()

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <Link to="/" className="font-semibold">
              AI Use-Case Tracker
            </Link>
            <nav className="flex gap-4 text-sm">
              <NavLink to="/" end className={navClass}>
                My use cases
              </NavLink>
              {isManager && (
                <>
                  <NavLink to="/review" className={navClass}>
                    Review
                  </NavLink>
                  <NavLink to="/dashboard" className={navClass}>
                    Dashboard
                  </NavLink>
                </>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-gray-600">{user?.email}</span>
            <button
              onClick={handleLogout}
              className="rounded border border-gray-300 px-3 py-1 hover:bg-gray-100"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
