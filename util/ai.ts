import { OpenAI } from 'langchain/llms/openai'
import { PromptTemplate } from 'langchain/prompts'
import { loadQARefineChain } from 'langchain/chains'
import { MemoryVectorStore } from 'langchain/vectorstores/memory'
import { OpenAIEmbeddings } from 'langchain/embeddings/openai'

import {
  StructuredOutputParser,
  OutputFixingParser,
} from 'langchain/output_parsers'
import { Document } from 'langchain/document'
import { z } from 'zod'

const parser = StructuredOutputParser.fromZodSchema(
  z.object({
    mood: z
      .string()
      .describe('the mood of the person who wrote the journal entry.'),
    subject: z.string().describe('the subject of the journal entry.'),
    negative: z
      .boolean()
      .describe(
        'is the journal entry negative? (i.e. does it contain negative emotions?).'
      ),
    summary: z.string().describe('quick summary of the entire entry.'),
    color: z
      .string()
      .describe(
        'a hexidecimal color code that represents the mood of the entry. Example #0101fe for blue representing happiness.'
      ),
    sentimentScore: z
      .number()
      .describe(
        'sentiment of the text and rated on a scale from -10 to 10, where -10 is extremely negative, 0 is neutral, and 10 is extremely positive.'
      ),
  })
)

const OPENAI_API_KEY = process.env.OPENAI_API_KEY
const OPENAI_API_BASE = process.env.OPENAI_API_BASE

const getPrompt = async (content) => {
  const format_instructions = parser.getFormatInstructions()

  const prompt = new PromptTemplate({
    template:
      'Analyze the following journal entry. Follow the intrusctions and format your response to match the format instructions, no matter what! \n{format_instructions}\n{entry}',
    inputVariables: ['entry'],
    partialVariables: { format_instructions },
  })

  const input = await prompt.format({
    entry: content,
  })

  return input
}

export const analyzeEntry = async (entry) => {
  const input = await getPrompt(entry.content)
  // Use explicit keys/base if provided so OpenRouter (or other OpenAI-compatible endpoints) can be used
  const model = new OpenAI({
    temperature: 0,
    modelName: 'gpt-3.5-turbo',
    ...(OPENAI_API_KEY ? { openAIApiKey: OPENAI_API_KEY } : {}),
    ...(OPENAI_API_BASE ? { baseUrl: OPENAI_API_BASE } : {}),
  })

  const output = await model.call(input)

  try {
    return parser.parse(output)
  } catch (e) {
    // If parsing fails, use a fixer LLM configured with the same credentials/base.
    const fixParser = OutputFixingParser.fromLLM(
      new OpenAI({
        temperature: 0,
        modelName: 'gpt-3.5-turbo',
        ...(OPENAI_API_KEY ? { openAIApiKey: OPENAI_API_KEY } : {}),
        ...(OPENAI_API_BASE ? { baseUrl: OPENAI_API_BASE } : {}),
      }),
      parser
    )
    const fix = await fixParser.parse(output)
    return fix
  }
}

export const qa = async (question, entries) => {
  const docs = entries.map(
    (entry) =>
      new Document({
        pageContent: entry.content,
        metadata: { source: entry.id, date: entry.createdAt },
      })
  )
  const model = new OpenAI({
    temperature: 0,
    modelName: 'gpt-3.5-turbo',
    ...(OPENAI_API_KEY ? { openAIApiKey: OPENAI_API_KEY } : {}),
    ...(OPENAI_API_BASE ? { baseUrl: OPENAI_API_BASE } : {}),
  })

  const chain = loadQARefineChain(model)

  // Configure embeddings to use the same API key / base if provided (OpenRouter must support embeddings)
  const embeddings = new OpenAIEmbeddings({
    ...(OPENAI_API_KEY ? { openAIApiKey: OPENAI_API_KEY } : {}),
    ...(OPENAI_API_BASE ? { baseUrl: OPENAI_API_BASE } : {}),
  })
  const store = await MemoryVectorStore.fromDocuments(docs, embeddings)
  const relevantDocs = await store.similaritySearch(question)
  const res = await chain.call({
    input_documents: relevantDocs,
    question,
  })

  return res.output_text
}
