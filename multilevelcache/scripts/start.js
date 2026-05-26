import getPort from 'get-port'
import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const cwd = path.resolve(__dirname, '..')

const serverPort = await getPort({ port: [4000, 4001, 4002, 4003, 4004, 4005] })
const apiBaseUrl = `http://localhost:${serverPort}/api/cache`
const env = {
  ...process.env,
  PORT: String(serverPort),
  VITE_API_BASE_URL: apiBaseUrl,
}

console.log(`Starting backend on ${apiBaseUrl}`)

const processes = [
  spawn('npm', ['run', 'server'], { cwd, env, shell: true, stdio: 'inherit' }),
  spawn('npm', ['run', 'client'], { cwd, env, shell: true, stdio: 'inherit' }),
]

const cleanup = (code) => {
  processes.forEach((proc) => proc.kill())
  process.exit(code)
}

process.on('SIGINT', () => cleanup(0))
process.on('SIGTERM', () => cleanup(0))

processes.forEach((proc) => {
  proc.on('exit', (code) => {
    if (code !== 0) cleanup(code || 1)
  })
})
