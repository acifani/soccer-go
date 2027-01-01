import { styleText } from 'node:util'
import * as api from '../api'
import { Fixture, FixtureDetails, Player, Team } from '../models'
import {
  FixtureDetailsTableBuilder,
  FixturesTableBuilder,
  PlayersTableBuilder,
} from '../tableBuilders'
import { printTitle } from '../utils/title'

export interface TeamOptions {
  players?: boolean
  fixtures?: boolean
  details?: boolean
}

export const printTeam = async (
  teamName: string,
  options: TeamOptions,
  leagueCode: string,
): Promise<void> => {
  const team = await fetchTeam(teamName, leagueCode)

  printTitle(team.shortName || team.name)
  printTeamDetails(team)

  if (options.fixtures) {
    const fixturesData = await api.getTeamFixtures(team)
    if (options.details) {
      const table = new FixtureDetailsTableBuilder().buildTable(fixturesData, FixtureDetails)
      console.log(table.toString())
    } else {
      const table = new FixturesTableBuilder().buildTable(fixturesData, Fixture)
      console.log(table.toString())
    }
  }

  if (options.players) {
    const table = new PlayersTableBuilder().buildTable(team.squad, Player)
    console.log(table.toString())
  }
}

function printTeamDetails(team: Team): void {
  // Header with full name
  console.log(styleText('cyan', styleText('bold', `\n📋 ${team.name}`)))
  console.log(styleText('dim', '─'.repeat(60)))

  const infoItems: string[] = []

  if (team.founded) {
    infoItems.push(
      `${styleText('yellow', '⚡')} Founded ${styleText('bold', team.founded.toString())}`,
    )
  }

  if (team.venue) {
    infoItems.push(`${styleText('green', '🏟️ ')} ${team.venue}`)
  }

  if (team.clubColors) {
    infoItems.push(`${styleText('magenta', '🎨')} ${team.clubColors}`)
  }

  if (infoItems.length > 0) {
    console.log(infoItems.join(styleText('dim', ' • ')))
  }

  const secondLine: string[] = []

  if (team.website) {
    const cleanWebsite = team.website.replace(/^https?:\/\//, '').replace(/\/$/, '')
    secondLine.push(`${styleText('blue', '🌐')} ${cleanWebsite}`)
  }

  if (team.coach) {
    const contractEnd = team.coach.contract.until
    const suffix = contractEnd ? ` ${styleText('dim', `(until ${contractEnd})`)}` : ''
    secondLine.push(`${styleText('cyan', '👤')} ${team.coach.name}${suffix}`)
  }

  if (secondLine.length > 0) {
    console.log(secondLine.join(styleText('dim', ' • ')))
  }

  if (team.runningCompetitions?.length > 0) {
    const competitions = team.runningCompetitions
      .map((c) => styleText('bold', c.name))
      .join(styleText('dim', ', '))
    console.log(`${styleText('yellow', '🏆')} ${competitions}`)
  }

  console.log(styleText('dim', '─'.repeat(60)))
  console.log()
}

async function fetchTeam(team: string, league: string): Promise<Team> {
  const teamId = await api.getTeamId(team, league)
  const teamData = await api.getTeam(teamId)
  return new Team(teamData)
}
