import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pool } from './pool.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const root = path.resolve(__dirname, '../../../')
const schemaPath = path.join(root, '../database/schema.sql')
const seedPath = path.join(root, '../database/seed.sql')

async function run() {
  const schema = await fs.readFile(schemaPath, 'utf8')
  const seed = await fs.readFile(seedPath, 'utf8')

  await pool.query(schema)
  await pool.query(seed)

  console.log('Banco preparado com sucesso.')
  await pool.end()
}

run().catch(async (error) => {
  console.error('Erro ao preparar banco:', error)
  await pool.end()
  process.exit(1)
})
