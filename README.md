# soccer-go

**soccer-go** is a node command line application to gather soccer stats and results. Heavily inspired by [nba-go](https://github.com/xxhomey19/nba-go).

## Install

Requirements:

- [Node.js](https://nodejs.org/en/) 22.22.2 or later, 24.15.0 or later, or 26 or later (`^22.22.2 || ^24.15.0 || >=26.0.0`).
- [football-data](https://www.football-data.org/) API key, which can be obtained [here](https://www.football-data.org/client/register)

You can install **soccer-go** with `npm` or `yarn`:

```
$ npm i -g soccer-go
or
$ yarn global add soccer-go
```

And then set the API key

```
$ export SOCCER_GO_API_KEY=<your api key>
```

## Usage

**soccer-go** can be launched globally by typing `soccer-go` or `sgo` in your terminal. It has two modes: **CLI** or **Visual**.

### Visual

Just launch `soccer-go`, you will be then prompted for info.

### CLI

There are 4 main commands:

- [`matchday` or `m`](#matchday)
- [`standings` or `s`](#league-standings)
- [`scorers` or `sc`](#top-scorers)
- [`team` or `t`](#team-fixtures)

Each of these commands will take the league code as first argument. Common ones are

- **PL** - Premier League
- **PD** - Primera Division
- **SA** - Serie A
- **BL1** - Bundesliga
- **FL1** - Ligue 1

### Supported Leagues

**Free tier** (12 leagues):

- PL - Premier League (England)
- ELC - Championship (England)
- PD - Primera División (Spain)
- BL1 - Bundesliga (Germany)
- SA - Serie A (Italy)
- FL1 - Ligue 1 (France)
- DED - Eredivisie (Netherlands)
- PPL - Primeira Liga (Portugal)
- BSA - Série A (Brazil)
- CL - Champions League
- WC - World Cup
- EC - European Championship

<details>
<summary><b>Additional paid tier leagues</b> (requires API subscription - <a href="https://www.football-data.org/pricing">pricing</a>)</summary>

- BL2 - 2. Bundesliga (Germany)
- DFB - DFB-Pokal (Germany)
- EL1 - League One (England)
- FAC - FA Cup (England)
- SB - Serie B (Italy)
- SD - Segunda División (Spain)
- FL2 - Ligue 2 (France)
- EL - Europa League
- CLQ - Champions League Qualification
- MLS - MLS (USA)
- ECF - UEFA Women's Euro

Check the [API coverage](https://www.football-data.org/coverage) for the complete list.

</details>

#### Matchday

**`$ soccer-go matchday <league> [options]`**

##### Options

- `--details`, `-d`: Show additional match details including referee information

> Examples:
>
> `$ soccer-go matchday SA`
>
> `$ soccer-go matchday PL --details`

<img src="./matchday.png" width="800" />

#### League standings

**`$ soccer-go standings <league>`**

> Example: `$ soccer-go standings PL`

<img src="./standings.png" width="800" />

#### Top scorers

**`$ soccer-go scorers <league>`**

Display the top goal scorers for a given league, including goals, assists, penalties, and matches played.

> Example: `$ soccer-go scorers PL`

<img src="./scorers.png" width="800" />

#### Team fixtures

**`$ soccer-go team <league> <team> [options]`**

##### Options

- `--fixtures`, `-f`: Print all the **games** played by the team in the current season
- `--players`, `-p`: Show the current **squad**
- `--details`, `-d`: Show additional fixture details (such as the referee) when used with `--fixtures`

> Examples:
>
> `$ soccer-go team PL "manchester united" -f`
>
> `$ soccer-go team SA juventus -fp`

<img src="./fixtures.png" width="800" />

... and more.

## Development

Use [Bun 1.5.0](https://bun.com/) for development. Run the CLI from source with Bun, or build the npm package for Node.js LTS.

```sh
bun install --frozen-lockfile
bun run start --help
bun run build      # Compile the Node.js package
bun run format
bun run test       # Format, lint, type-check and run tests in an isolated home
bun run test:node  # Verify the npm runtime
bun run coverage
bun run watch:test
```

Both test runners use the same CommonJS output so the tests can mock module exports.

### Standalone executable

```sh
bun run build:bin
bun run smoke:bin dist/soccer-go-linux-x64  # Use the path printed by the build
```

Copy the executable to a matching system. It needs no Node.js, Bun or npm install.
Set `SOCCER_GO_API_KEY` in your shell. The binary ignores local `.env` and Bun configuration files.

Native builds use Bun's experimental AOT compiler and trimming. Use `--mode standard`
for the larger fallback. Cross-builds use trimming alone, for example
`bun run build:bin --target bun-darwin-arm64`. Target Linux, macOS or Windows on
x64 or arm64. For Alpine, use a `-musl` Linux target.

Run `bun run build && bun run measure:bin` to compare build sizes and startup times.
