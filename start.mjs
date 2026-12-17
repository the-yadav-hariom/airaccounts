import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const serviceDir = path.join(__dirname, 'service')
const clientDir = path.join(__dirname, 'client')

console.log('Starting Air Dream Backend Service (port 5000) & React Client (port 5173)...')

const serviceProc = spawn('node', ['--watch', 'server.js'], {
  cwd: serviceDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
})

const clientProc = spawn('npm', ['run', 'dev'], {
  cwd: clientDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
})

function shutdown() {
  serviceProc.kill()
  clientProc.kill()
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
