import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import {
  isErrorNodeSystemError,
  ErrorCode,
  ApplicationError,
  formatErrorForPrinting,
  handleCommandError,
} from './errors'

describe('isErrorNodeSystemError', () => {
  it('should return true for Node.js system error', () => {
    const error: NodeJS.ErrnoException = {
      name: 'Error',
      message: 'ENOENT: no such file or directory',
      code: 'ENOENT',
      errno: -2,
      syscall: 'open',
    }

    assert.equal(isErrorNodeSystemError(error), true)
  })

  it('should return false for generic Error', () => {
    const error = new Error('Generic error')

    assert.equal(isErrorNodeSystemError(error), false)
  })

  it('should return false for string instead of throwing', () => {
    assert.equal(isErrorNodeSystemError('error string'), false)
  })

  it('should return false for null instead of throwing', () => {
    assert.equal(isErrorNodeSystemError(null), false)
  })

  it('should return false for object missing system error properties', () => {
    const error = { code: 'SOME_CODE', message: 'Some message' }

    assert.equal(isErrorNodeSystemError(error), false)
  })

  it('should return false when system error fields have the wrong types', () => {
    const error = { code: 'ENOENT', errno: '-2', syscall: 'open' }

    assert.equal(isErrorNodeSystemError(error), false)
  })
})

describe('ApplicationError', () => {
  it('should construct with GENERIC error code and message', () => {
    const error = new ApplicationError(ErrorCode.GENERIC, 'Something went wrong')

    assert.equal(error.code, ErrorCode.GENERIC)
    assert.equal(error.extraData, 'Something went wrong')
  })

  it('should construct with API_KEY_MISSING error code', () => {
    const error = new ApplicationError(ErrorCode.API_KEY_MISSING)

    assert.equal(error.code, ErrorCode.API_KEY_MISSING)
    assert.equal(error.extraData, undefined)
  })

  it('should construct with API_KEY_INVALID error code', () => {
    const error = new ApplicationError(ErrorCode.API_KEY_INVALID)

    assert.equal(error.code, ErrorCode.API_KEY_INVALID)
    assert.equal(error.extraData, undefined)
  })

  it('should construct with API_RESPONSE_400 error code', () => {
    const error = new ApplicationError(ErrorCode.API_RESPONSE_400, 'Bad request reason')

    assert.equal(error.code, ErrorCode.API_RESPONSE_400)
    assert.equal(error.extraData, 'Bad request reason')
  })

  it('should construct with API_RESPONSE_429 error code', () => {
    const error = new ApplicationError(ErrorCode.API_RESPONSE_429)

    assert.equal(error.code, ErrorCode.API_RESPONSE_429)
    assert.equal(error.extraData, undefined)
  })

  it('should construct with API_RESPONSE_500 error code', () => {
    const error = new ApplicationError(ErrorCode.API_RESPONSE_500)

    assert.equal(error.code, ErrorCode.API_RESPONSE_500)
    assert.equal(error.extraData, undefined)
  })

  it('should construct with TEAM_NOT_FOUND error code', () => {
    const error = new ApplicationError(ErrorCode.TEAM_NOT_FOUND, 'Liverpool')

    assert.equal(error.code, ErrorCode.TEAM_NOT_FOUND)
    assert.equal(error.extraData, 'Liverpool')
  })

  it('should construct with LEAGUE_NOT_FOUND_BY_NAME error code', () => {
    const error = new ApplicationError(ErrorCode.LEAGUE_NOT_FOUND_BY_NAME, 'Bundesliga')

    assert.equal(error.code, ErrorCode.LEAGUE_NOT_FOUND_BY_NAME)
    assert.equal(error.extraData, 'Bundesliga')
  })

  it('should construct with LEAGUE_NOT_FOUND_BY_CODE error code', () => {
    const error = new ApplicationError(ErrorCode.LEAGUE_NOT_FOUND_BY_CODE, 'XYZ')

    assert.equal(error.code, ErrorCode.LEAGUE_NOT_FOUND_BY_CODE)
    assert.equal(error.extraData, 'XYZ')
  })

  it('should construct with NETWORK_UNREACHABLE error code', () => {
    const error = new ApplicationError(ErrorCode.NETWORK_UNREACHABLE)

    assert.equal(error.code, ErrorCode.NETWORK_UNREACHABLE)
    assert.equal(error.extraData, undefined)
  })

  it('should be instance of Error', () => {
    const error = new ApplicationError(ErrorCode.GENERIC, 'test')

    assert.ok(error instanceof Error)
  })
})

describe('formatErrorForPrinting', () => {
  it('should format GENERIC error with extra data', () => {
    const result = formatErrorForPrinting(ErrorCode.GENERIC, 'File not found')

    assert.match(result, /Something unexpected happened/)
    assert.match(result, /File not found/)
  })

  it('should format API_KEY_MISSING error with setup instructions', () => {
    const result = formatErrorForPrinting(ErrorCode.API_KEY_MISSING)

    assert.match(result, /SOCCER_GO_API_KEY environment variable not set/)
    assert.match(result, /export SOCCER_GO_API_KEY/)
    assert.match(result, /https:\/\/www\.football-data\.org\/client\/register/)
  })

  it('should format API_KEY_INVALID error with verification instructions', () => {
    const result = formatErrorForPrinting(ErrorCode.API_KEY_INVALID)

    assert.match(result, /API key set is invalid/)
    assert.match(result, /echo \$SOCCER_GO_API_KEY/)
  })

  it('should format API_RESPONSE_400 error with reason', () => {
    const result = formatErrorForPrinting(ErrorCode.API_RESPONSE_400, 'Invalid league code')

    assert.match(result, /Something went wrong with your request/)
    assert.match(result, /Invalid league code/)
  })

  it('should format API_RESPONSE_429 error', () => {
    const result = formatErrorForPrinting(ErrorCode.API_RESPONSE_429)

    assert.match(result, /too many requests/)
    assert.match(result, /wait a minute/)
  })

  it('should format API_RESPONSE_500 error', () => {
    const result = formatErrorForPrinting(ErrorCode.API_RESPONSE_500)

    assert.match(result, /Cannot retrieve data at this time/)
    assert.match(result, /try again later/)
  })

  it('should format LEAGUE_NOT_FOUND_BY_NAME error', () => {
    const result = formatErrorForPrinting(ErrorCode.LEAGUE_NOT_FOUND_BY_NAME, 'Serie A')

    assert.match(result, /Could not find league "Serie A"/)
  })

  it('should format LEAGUE_NOT_FOUND_BY_CODE error', () => {
    const result = formatErrorForPrinting(ErrorCode.LEAGUE_NOT_FOUND_BY_CODE, 'ABC')

    assert.match(result, /Could not find league with code "ABC"/)
  })

  it('should format TEAM_NOT_FOUND error', () => {
    const result = formatErrorForPrinting(ErrorCode.TEAM_NOT_FOUND, 'Manchester City')

    assert.match(result, /Could not find team "Manchester City"/)
  })

  it('should format NETWORK_UNREACHABLE error', () => {
    const result = formatErrorForPrinting(ErrorCode.NETWORK_UNREACHABLE)

    assert.match(result, /Could not contact the server/)
    assert.match(result, /check your internet connection/)
  })
})

describe('handleCommandError', () => {
  const setup = () => {
    const consoleError = mock.method(console, 'error', () => {})
    const exit = mock.method(process, 'exit', () => {
      throw new Error('process.exit called')
    })
    return { consoleError, exit }
  }

  afterEach(() => {
    mock.restoreAll()
  })

  it('should handle ApplicationError with API_KEY_MISSING', () => {
    const { consoleError, exit } = setup()
    const error = new ApplicationError(ErrorCode.API_KEY_MISSING)

    assert.throws(() => handleCommandError(error), /process.exit called/)
    assert.match(String(consoleError.mock.calls[0].arguments[0]), /SOCCER_GO_API_KEY/)
    assert.deepEqual(exit.mock.calls[0].arguments, [ErrorCode.API_KEY_MISSING])
  })

  it('should handle ApplicationError with TEAM_NOT_FOUND', () => {
    const { consoleError, exit } = setup()
    const error = new ApplicationError(ErrorCode.TEAM_NOT_FOUND, 'Arsenal')

    assert.throws(() => handleCommandError(error), /process.exit called/)
    assert.match(String(consoleError.mock.calls[0].arguments[0]), /Arsenal/)
    assert.deepEqual(exit.mock.calls[0].arguments, [ErrorCode.TEAM_NOT_FOUND])
  })

  it('should handle ApplicationError with API_RESPONSE_429', () => {
    const { consoleError, exit } = setup()
    const error = new ApplicationError(ErrorCode.API_RESPONSE_429)

    assert.throws(() => handleCommandError(error), /process.exit called/)
    assert.match(String(consoleError.mock.calls[0].arguments[0]), /too many requests/)
    assert.deepEqual(exit.mock.calls[0].arguments, [ErrorCode.API_RESPONSE_429])
  })

  it('should handle ApplicationError with NETWORK_UNREACHABLE', () => {
    const { consoleError, exit } = setup()
    const error = new ApplicationError(ErrorCode.NETWORK_UNREACHABLE)

    assert.throws(() => handleCommandError(error), /process.exit called/)
    assert.match(String(consoleError.mock.calls[0].arguments[0]), /Could not contact/)
    assert.deepEqual(exit.mock.calls[0].arguments, [ErrorCode.NETWORK_UNREACHABLE])
  })

  it('should handle generic Error with GENERIC code', () => {
    const { consoleError, exit } = setup()
    const error = new Error('Something broke')

    assert.throws(() => handleCommandError(error), /process.exit called/)
    assert.match(String(consoleError.mock.calls[0].arguments[0]), /Something broke/)
    assert.deepEqual(exit.mock.calls[0].arguments, [ErrorCode.GENERIC])
  })

  it('should handle string error with GENERIC code', () => {
    const { consoleError, exit } = setup()

    assert.throws(() => handleCommandError('String error message'), /process.exit called/)
    assert.match(String(consoleError.mock.calls[0].arguments[0]), /String error message/)
    assert.deepEqual(exit.mock.calls[0].arguments, [ErrorCode.GENERIC])
  })

  it('should format error message before logging for ApplicationError', () => {
    const { consoleError } = setup()
    const error = new ApplicationError(ErrorCode.LEAGUE_NOT_FOUND_BY_CODE, 'XYZ')

    assert.throws(() => handleCommandError(error), /process.exit called/)
    assert.deepEqual(consoleError.mock.calls[0].arguments, [
      formatErrorForPrinting(ErrorCode.LEAGUE_NOT_FOUND_BY_CODE, 'XYZ'),
    ])
  })

  it('should call console.error exactly once', () => {
    const { consoleError } = setup()
    const error = new ApplicationError(ErrorCode.API_KEY_MISSING)

    assert.throws(() => handleCommandError(error), /process.exit called/)
    assert.equal(consoleError.mock.callCount(), 1)
  })

  it('should call process.exit exactly once', () => {
    const { exit } = setup()
    const error = new ApplicationError(ErrorCode.API_KEY_MISSING)

    assert.throws(() => handleCommandError(error), /process.exit called/)
    assert.equal(exit.mock.callCount(), 1)
  })
})
