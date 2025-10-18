#!/usr/bin/env node
import fetch from 'node-fetch'

const key = process.env.OPENAI_API_KEY
const base = process.env.OPENAI_API_BASE || 'https://api.openai.com/v1'

if (!key) {
  console.error('Please set OPENAI_API_KEY in your environment (or-... for OpenRouter).')
  process.exit(1)
}

async function testChat() {
  console.log('Testing chat endpoint...')
  const url = base.replace(/\/$/, '') + '/chat/completions'
  const payload = {
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: 'Say hi and confirm chat works.' }],
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const json = await res.text()
  console.log('Chat status:', res.status)
  console.log('Chat response (truncated):', json.slice(0, 1000))
}

async function testEmbeddings() {
  console.log('\nTesting embeddings endpoint...')
  // OpenAI embeddings endpoint
  const url = base.replace(/\/$/, '') + '/embeddings'
  const payload = {
    input: 'testing embeddings',
    model: 'text-embedding-3-small',
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const json = await res.text()
  console.log('Embeddings status:', res.status)
  console.log('Embeddings response (truncated):', json.slice(0, 1000))
}

async function main() {
  try {
    await testChat()
    await testEmbeddings()
  } catch (err) {
    console.error('Test failed:', err.message || err)
    process.exit(2)
  }
}

main()
