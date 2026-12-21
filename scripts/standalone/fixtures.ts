import fs from 'node:fs'
import path from 'node:path'
import { version } from '../../package.json'

const API = 'https://api.football-data.org/v4'
const score = { fullTime: {}, halfTime: {} }
const match = (utcDate: string, status: string, home: string, away: string) => ({
  utcDate,
  status,
  score,
  homeTeam: { name: home },
  awayTeam: { name: away },
})
const matches = [
  match('2026-01-10', 'FINISHED', 'Arsenal FC', 'Liverpool FC'),
  match('2026-01-11', 'SCHEDULED', 'Manchester City', 'Arsenal FC'),
]
const city = { position: 1, team: { name: 'Manchester City' }, playedGames: 20, points: 46 }
const arsenal = { position: 2, team: { name: 'Arsenal FC' }, playedGames: 20, points: 44 }
const standings = { standings: [{ type: 'TOTAL', group: '', table: [city, arsenal] }] }
const haaland = { player: { name: 'Erling Haaland' }, team: { shortName: 'Man City' }, goals: 21 }
const salah = { player: { name: 'Mohamed Salah' }, team: { name: 'Liverpool FC' }, goals: 18 }
const scorers = { scorers: [haaland, salah] }
const player = { name: 'Bukayo Saka', dateOfBirth: '2001-09-05' }
const team = { id: 57, name: 'Arsenal FC', founded: 1886, squad: [player] }
const day = (now: number, o: number): string => new Date(now + o * 864e5).toISOString().slice(0, 10)

const buildCacheEntries = (now = Date.now()) => {
  return [
    [`${API}/competitions/PL/standings`, standings],
    [`${API}/competitions/PL/scorers`, scorers],
    [`${API}/competitions/PL/matches?dateFrom=${day(now, -3)}&dateTo=${day(now, 4)}`, { matches }],
    [`${API}/competitions/PL/teams`, { teams: [{ id: 57, name: 'Arsenal FC' }] }],
    [`${API}/teams/57`, team],
    [`${API}/teams/57/matches`, { matches }],
  ].map(([url, data]) => [url, { date: now, data }])
}

const cacheDir = (home: string): string =>
  process.platform === 'darwin'
    ? path.join(home, 'Library', 'Caches', 'soccer-go')
    : process.platform === 'win32'
      ? path.join(home, 'AppData', 'Local', 'Temp', 'soccer-go')
      : path.join(home, '.cache', 'soccer-go')

export const seedAppCache = (home: string, now = Date.now()) => {
  const dir = cacheDir(home)
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, 'cache')
  const entries = buildCacheEntries(now)
  fs.writeFileSync(file, JSON.stringify(entries))
  return { file, entries }
}

export function offlineEnv(home: string): Record<string, string> {
  const env: Record<string, string> = {
    HOME: home,
    USERPROFILE: home,
    TMPDIR: home,
    TMP: home,
    TEMP: home,
    PATH: '/dev/null',
    TZ: 'UTC',
    LANG: 'en_US.UTF-8',
    SOCCER_GO_API_KEY: 'offline',
    npm_registry: 'http://127.0.0.1:1/',
  }
  if (process.platform === 'win32') {
    env.SystemRoot = process.env.SystemRoot || 'C:\\Windows'
    env.PATH = path.join(env.SystemRoot, 'System32')
  }
  const dir = path.join(home, 'update-check')
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(
    path.join(dir, 'soccer-go-latest.json'),
    JSON.stringify({ latest: version, lastUpdate: Date.now() }),
  )
  return env
}
