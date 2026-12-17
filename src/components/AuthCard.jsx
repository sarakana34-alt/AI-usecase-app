import Footer from './Footer'

// Shared layout for the login and sign-up screens.
export default function AuthCard({ title, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-sm rounded-lg bg-white p-8 shadow">
          <h1 className="mb-6 text-xl font-semibold">{title}</h1>
          {children}
          {footer && <div className="mt-6 text-sm text-gray-600">{footer}</div>}
        </div>
      </div>
      <Footer />
    </div>
  )
}

export const inputClass =
  'mt-1 block w-full rounded border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500'

export const buttonClass =
  'w-full rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50'
