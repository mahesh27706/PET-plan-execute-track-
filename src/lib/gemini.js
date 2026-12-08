import { GoogleGenAI } from '@google/genai'

const apiKey = import.meta.env.VITE_GEMINI_API_KEY

if (!apiKey) {
  console.warn('⚠️  Gemini API key missing. Add VITE_GEMINI_API_KEY to .env')
}

const ai = new GoogleGenAI({ apiKey: apiKey || 'placeholder' })

const MODEL = 'gemini-2.0-flash'

// ─── Core generator ──────────────────────────────────────────
export async function generateContent(prompt, systemInstruction = null) {
  try {
    const config = systemInstruction
      ? { systemInstruction }
      : {}

    const response = await ai.models.generateContent({
      model: MODEL,
      config,
      contents: prompt,
    })

    return response.text
  } catch (err) {
    console.error('Gemini error:', err)
    throw new Error('AI generation failed. Check your API key.')
  }
}

// ─── Streaming generator ─────────────────────────────────────
export async function* generateContentStream(prompt, systemInstruction = null) {
  const config = systemInstruction ? { systemInstruction } : {}

  const response = await ai.models.generateContentStream({
    model: MODEL,
    config,
    contents: prompt,
  })

  for await (const chunk of response) {
    yield chunk.text
  }
}

// ─── Problem Recommendation ───────────────────────────────────
export async function recommendDailyProblem(solvedProblems = [], customPrompt = null) {
  const recentTopics = [...new Set(solvedProblems.flatMap(p => p.tags || []))].slice(0, 8)
  const recentProblems = solvedProblems.slice(-5).map(p => `${p.title} (${p.difficulty})`).join(', ')

  const prompt = customPrompt || `
    You are a competitive programming coach. Based on my recent solved problems:
    Recent problems: ${recentProblems || 'None yet'}
    Topics I've covered: ${recentTopics.join(', ') || 'None yet'}
    
    Recommend ONE specific LeetCode problem I should solve today to improve my skills.
    Format your response as JSON:
    {
      "title": "Problem Title",
      "difficulty": "Easy|Medium|Hard",
      "url": "https://leetcode.com/problems/...",
      "topics": ["topic1", "topic2"],
      "reason": "Brief explanation why this problem",
      "hint": "One sentence hint"
    }
    Return ONLY the JSON, no other text.
  `

  const text = await generateContent(prompt)
  try {
    const cleaned = text.replace(/```json\n?|\n?```/g, '').trim()
    return JSON.parse(cleaned)
  } catch {
    return {
      title: 'Two Sum',
      difficulty: 'Easy',
      url: 'https://leetcode.com/problems/two-sum/',
      topics: ['Array', 'Hash Table'],
      reason: 'Great foundational problem to warm up',
      hint: 'Think about using a hash map to store complements',
    }
  }
}

// ─── Roadmap Scheduler ────────────────────────────────────────
export async function generateRoadmapSchedule(roadmapContent, hoursPerDay = 2) {
  const prompt = `
    You are an expert learning coach. Here is a learning roadmap:
    
    ${roadmapContent}
    
    Break this roadmap down into daily actionable study chunks assuming I have ${hoursPerDay} hours a day.
    
    Return ONLY a JSON array in this format:
    [
      {
        "day": 1,
        "title": "Day 1: Topic Title",
        "tasks": ["Task 1", "Task 2", "Task 3"],
        "estimatedHours": 2,
        "resources": ["resource1", "resource2"],
        "category": "category name"
      }
    ]
    
    Make it practical, progressive, and achievable. Include 14-30 days depending on roadmap complexity.
    Return ONLY the JSON array, no markdown or extra text.
  `

  const text = await generateContent(prompt)
  try {
    const cleaned = text.replace(/```json\n?|\n?```/g, '').trim()
    return JSON.parse(cleaned)
  } catch {
    return []
  }
}

// ─── Context-aware System Prompt Builder ─────────────────────
export function buildSystemPrompt(userStats = {}) {
  return `You are PET — the AI companion for a developer productivity app called "Plan, Execute & Track".
  
You are helpful, encouraging, technically precise, and concise.

Current user stats:
- Coding problems solved: ${userStats.problemsSolved || 0} (Easy: ${userStats.easy || 0}, Medium: ${userStats.medium || 0}, Hard: ${userStats.hard || 0})
- Problems to revise: ${userStats.toRevise || 0}
- Active courses: ${userStats.activeCourses || 0}
- Active projects: ${userStats.activeProjects || 0}
- Pending tasks: ${userStats.pendingTasks || 0}
- Active roadmaps: ${userStats.activeRoadmaps || 0}

When answering:
- Reference the user's actual data when relevant
- Give specific, actionable advice
- Keep answers under 200 words unless asked for more detail
- Format code in markdown code blocks
- Be motivating but honest about skill gaps

You can help with: debugging code, explaining algorithms, study planning, project ideas, career advice for developers, and anything tech-related.`
}
