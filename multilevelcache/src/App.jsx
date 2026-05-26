import { useEffect, useState } from 'react'
import {
  putKey,
  getKey,
  deleteKey,
  resetCache,
  getStats,
  setPolicy,
  simulateRequests,
} from './services/api'
import './App.css'

function App() {
  const [key, setKey] = useState('')
  const [value, setValue] = useState('')
  const [ttl, setTtl] = useState('0')
  const [policy, setPolicyState] = useState('LRU')
  const [message, setMessage] = useState('Ready')
  const [error, setError] = useState('')
  const [stats, setStats] = useState(null)
  const [cacheResult, setCacheResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const refreshStats = async () => {
    try {
      const response = await getStats()
      setStats(response.data)
    } catch {
      setError('Unable to fetch cache stats. Is the backend running?')
    }
  }

  useEffect(() => {
    const init = async () => {
      await refreshStats()
    }

    init()
  }, [])

  const runAction = async (action) => {
    try {
      setLoading(true)
      setError('')
      setMessage('Working...')
      await action()
      await refreshStats()
    } catch (err) {
      const errMessage = err?.response?.data?.error || err?.message || 'Unknown error'
      setError(errMessage)
      setMessage('Failed')
    } finally {
      setLoading(false)
    }
  }

  const handlePut = async () => {
    if (!key.trim() || !value.trim()) {
      setError('Key and Value are required.')
      return
    }

    await runAction(async () => {
      const response = await putKey({ key: key.trim(), value: value.trim(), ttl: Number(ttl) })
      setMessage(response.data.message)
      setCacheResult(response.data)
    })
  }

  const handleGet = async () => {
    if (!key.trim()) {
      setError('Key is required.')
      return
    }

    await runAction(async () => {
      const response = await getKey(key.trim())
      setCacheResult(response.data)
      setMessage(response.data.hit ? `HIT at ${response.data.level}` : 'MISS')
    })
  }

  const handleDelete = async () => {
    if (!key.trim()) {
      setError('Key is required.')
      return
    }

    await runAction(async () => {
      const response = await deleteKey(key.trim())
      setMessage(response.data.message)
      setCacheResult(response.data)
    })
  }

  const handleReset = async () => {
    await runAction(async () => {
      const response = await resetCache()
      setMessage(response.data.message)
      setCacheResult(null)
    })
  }

  const handlePolicyChange = async (nextPolicy) => {
    setPolicyState(nextPolicy)
    await runAction(async () => {
      const response = await setPolicy(nextPolicy)
      setMessage(response.data.message)
      setCacheResult(null)
    })
  }

  const handleSimulate = async () => {
    await runAction(async () => {
      const response = await simulateRequests()
      setMessage(response.data.message)
      setCacheResult(response.data)
    })
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Multi Level Cache</h1>
        <p>React + Node.js cache simulation with L1 / L2 / L3 policy support.</p>
      </header>

      <main className="app-main">
        <section className="controls-panel">
          <div className="control-group">
            <label htmlFor="cache-key">Key</label>
            <input
              id="cache-key"
              value={key}
              onChange={(event) => setKey(event.target.value)}
              placeholder="Enter cache key"
              disabled={loading}
            />
          </div>

          <div className="control-group">
            <label htmlFor="cache-value">Value</label>
            <input
              id="cache-value"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="Enter cache value"
              disabled={loading}
            />
          </div>

          <div className="control-group small">
            <label htmlFor="cache-ttl">TTL (seconds)</label>
            <input
              id="cache-ttl"
              type="number"
              min="0"
              value={ttl}
              onChange={(event) => setTtl(event.target.value)}
              disabled={loading}
            />
          </div>

          <div className="button-row">
            <button type="button" onClick={handlePut} disabled={loading}>
              Put Key
            </button>
            <button type="button" onClick={handleGet} disabled={loading}>
              Get Key
            </button>
            <button type="button" onClick={handleDelete} disabled={loading}>
              Delete Key
            </button>
          </div>

          <div className="button-row">
            <button type="button" onClick={handleReset} disabled={loading}>
              Reset Cache
            </button>
            <button type="button" onClick={handleSimulate} disabled={loading}>
              Simulate Requests
            </button>
          </div>

          <div className="policy-row">
            <span>Eviction policy:</span>
            {['LRU', 'LFU'].map((option) => (
              <button
                key={option}
                type="button"
                className={option === policy ? 'active' : ''}
                onClick={() => handlePolicyChange(option)}
                disabled={loading}
              >
                {option}
              </button>
            ))}
          </div>
        </section>

        <section className="status-panel">
          <div className="status-card">
            <h2>Status</h2>
            <p className={error ? 'error' : 'info'}>{error || message}</p>
            <p className="note">API base: {import.meta.env.VITE_API_BASE_URL || '/api/cache'}</p>
          </div>

          <div className="status-card">
            <h2>Latest Response</h2>
            <pre>{cacheResult ? JSON.stringify(cacheResult, null, 2) : 'No action taken yet.'}</pre>
          </div>

          <div className="status-card stats-card">
            <h2>Cache Stats</h2>
            {stats ? (
              <div className="stats-grid">
                <div>
                  <span>Policy</span>
                  <strong>{stats.policy}</strong>
                </div>
                <div>
                  <span>Hits</span>
                  <strong>{stats.hits}</strong>
                </div>
                <div>
                  <span>Misses</span>
                  <strong>{stats.misses}</strong>
                </div>
                <div>
                  <span>L1 size</span>
                  <strong>{stats.sizes?.L1 ?? 0}</strong>
                </div>
                <div>
                  <span>L2 size</span>
                  <strong>{stats.sizes?.L2 ?? 0}</strong>
                </div>
                <div>
                  <span>L3 size</span>
                  <strong>{stats.sizes?.L3 ?? 0}</strong>
                </div>
              </div>
            ) : (
              <p>Loading stats...</p>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
