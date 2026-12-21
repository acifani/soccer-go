#!/usr/bin/env node

import { Command } from '@commander-js/extra-typings'
import { styleText } from 'node:util'
import pkg from '../package.json'
import { handleCommandError } from './utils/errors'

const loadCommands = () => import('./commands/index.js')

const askQuestions = async (): Promise<void> => {
  try {
    const [{ questions }, { getLeagueByName }, commands] = await Promise.all([
      import('./constants/questions.js'),
      import('./constants/leagues.js'),
      loadCommands(),
    ])
    const answers = await questions()
    const league = getLeagueByName(answers.league)
    switch (answers.main) {
      case 'matchday':
        await commands.printMatchday(league.code)
        break
      case 'standings':
        await commands.printStandings(league.code)
        break
      case 'scorers':
        await commands.printScorers(league.code)
        break
      case 'team':
        await commands.printTeam(answers.teamName, answers.teamOptions, league.code)
        break
    }
  } catch (error) {
    // Handle cancellation gracefully
    if (error instanceof Error && error.name === 'ExitPromptError') {
      process.exit(0)
    }
    handleCommandError(error)
  }
}

;(async (): Promise<void> => {
  if (process.argv.length === 2) {
    await askQuestions()
    return
  }

  const program = new Command()
  program
    .name('sgo')
    .description('⚽ Get soccer stats and results from your terminal')
    .version(pkg.version)
    .addHelpText(
      'after',
      `
Examples:
  ${styleText('green', 'sgo')}                       Run in interactive mode
  ${styleText('green', 'sgo standings PL')}          Show Premier League table
  ${styleText('green', 'sgo scorers PL')}            Show Premier League top scorers
  ${styleText('green', 'sgo matchday SA')}           Show Serie A matchday fixtures
  ${styleText('green', 'sgo team PL arsenal -f')}    Show Arsenal fixtures

League Codes:
  PL (Premier League), SA (Serie A), BL1 (Bundesliga),
  PD (La Liga), FL1 (Ligue 1), CL (Champions League), etc.

Run ${styleText('cyan', 'sgo')} with no arguments for interactive mode.
`,
    )

  program
    .command('standings')
    .alias('s')
    .argument('<league>', 'League code (e.g., PL, SA, BL1)')
    .description('Get the full league table')
    .addHelpText(
      'after',
      `
Example:

  ${styleText('green', 'sgo s SA')}    Print Serie A table
`,
    )
    .action(async (league) => (await loadCommands()).printStandings(league))

  program
    .command('matchday')
    .alias('m')
    .argument('<league>', 'League code (e.g., PL, SA, BL1)')
    .description('Get matchday fixtures for a given league')
    .option('-d, --details', 'Include additional details (e.g., referee)')
    .addHelpText(
      'after',
      `
Example:
  ${styleText('green', 'sgo m SA')}          Print Serie A matchday
  ${styleText('green', 'sgo m PL --details')} Print with additional details (referee)
`,
    )
    .action(async (league, opts) => (await loadCommands()).printMatchday(league, opts.details))

  program
    .command('scorers')
    .alias('sc')
    .argument('<league>', 'League code (e.g., PL, SA, BL1)')
    .description('Get top scorers for a given league')
    .addHelpText(
      'after',
      `
Example:
  ${styleText('green', 'sgo sc PL')}    Print Premier League top scorers
`,
    )
    .action(async (league) => (await loadCommands()).printScorers(league))

  program
    .command('team')
    .alias('t')
    .argument('<league>', 'League code (e.g., PL, SA, BL1)')
    .argument('<team>', 'Team name (use quotes for multi-word names)')
    .description('Get team information, fixtures, and players')
    .option('-f, --fixtures', 'Include fixtures')
    .option('-p, --players', 'Include player infos')
    .option('-d, --details', 'Include additional details (e.g., referee)')
    .addHelpText(
      'after',
      `
Example:
  ${styleText('green', 'sgo t SA roma -f')}             Print AS Roma fixtures
  ${styleText('green', 'sgo t PD "real madrid" -p')}    Print Real Madrid players
`,
    )
    .action(async (league, team, opts) => (await loadCommands()).printTeam(team, opts, league))

  await program.parseAsync(process.argv)
})().catch(handleCommandError)

process.on('uncaughtException', handleCommandError)

process.once('beforeExit', async () => {
  // update-check can leave a timed-out socket open after the command has finished.
  setTimeout(() => process.exit(), 2500).unref()
  const { checkForUpdates } = await import('./utils/update-check.js')
  await checkForUpdates(pkg)
})
