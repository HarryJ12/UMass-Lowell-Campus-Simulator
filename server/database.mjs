import { readFileSync } from 'node:fs'

export async function initialize(db) {
  const schema = readFileSync('server/schema.sql', 'utf8')
  try {
    await db.executeMultiple(schema)
    return db
  } catch (error) {
    db.close()
    throw error
  }
}
