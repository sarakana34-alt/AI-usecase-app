import { useAuth } from '../hooks/useAuth'

// Placeholder start page for logged-in users. Use-case features come later.
export default function HomePage() {
  const { user } = useAuth()
  const name = user?.user_metadata?.full_name || user?.email

  return (
    <div>
      <h1 className="text-2xl font-bold">Welcome, {name}</h1>
      <p className="mt-2 text-gray-600">You are logged in. Use cases will appear here.</p>
    </div>
  )
}
