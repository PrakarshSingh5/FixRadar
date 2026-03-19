import { Queue } from 'bullmq'
import IORedis from 'ioredis'

export const redisConnection = new IORedis(
  process.env.REDIS_URL || 'redis://localhost:6379',
  { maxRetriesPerRequest: null }
)

redisConnection.on('connect', () => console.log('Redis connected'))
redisConnection.on('error', (err) => console.error('Redis error:', err.message))

export const analysisQueue = new Queue('error-analysis', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 100,
    removeOnFail: 200,
  },
})

export async function enqueueAnalysis(payload) {
  const job = await analysisQueue.add('analyse', payload, {
    priority: payload.level === 'fatal' ? 1 : 2,
  })
  console.log(`Queued job ${job.id} for: ${payload.title}`)
  return job.id
}
