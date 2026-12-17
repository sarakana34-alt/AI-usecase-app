export const GITHUB_REPO_URL = 'https://github.com/sarakana34-alt/AI-usecase-app'

// Footer with the link to the project's GitHub repository, shown on every page.
export default function Footer() {
  return (
    <footer className="border-t bg-white py-4 text-center text-sm text-gray-600">
      <a
        href={GITHUB_REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 hover:underline"
      >
        View the source on GitHub
      </a>
    </footer>
  )
}
