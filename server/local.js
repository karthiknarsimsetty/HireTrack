import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
export async function localMongo(persist = false) {
  const dbPath = path.resolve('.local/data')
  if (persist) await mkdir(dbPath, { recursive: true })
  const previous = persist
    ? Number(await readFile('.local/mongo-port', 'utf8').catch(() => ''))
    : 0
  const port =
    Number.isInteger(previous) && previous > 1024 && previous <= 65535
      ? previous
      : undefined
  const database = await MongoMemoryServer.create({
    binary: { version: '8.0.14' },
    instance: {
      storageEngine: 'wiredTiger',
      ...(persist ? { dbPath, port } : {}),
    },
  })
  if (persist)
    await writeFile('.local/mongo-port', String(database.instanceInfo.port))
  return database
}
