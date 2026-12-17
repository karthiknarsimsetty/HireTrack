import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
export async function localMongo(persist = false) {
  const dbPath = path.resolve('.local/data')
  if (persist) await mkdir(dbPath, { recursive: true })
  return MongoMemoryServer.create({
    binary: { version: '8.0.14' },
    instance: { storageEngine: 'wiredTiger', ...(persist ? { dbPath } : {}) },
  })
}
