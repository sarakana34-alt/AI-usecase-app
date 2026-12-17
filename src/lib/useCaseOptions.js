// Allowed values for use_cases.status and use_cases.ai_tool.
// They must match the check constraints in supabase/migrations/004_...sql.

export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']
