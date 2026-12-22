# soccer-go

**soccer-go** shows soccer results and stats in your terminal. Inspired by [nba-go](https://github.com/xxhomey19/nba-go).

## Install

Choose one distribution:

- **Standalone executable.** Extract the archive for your OS and CPU and put the executable on your `PATH` as `soccer-go` (or `soccer-go.exe` on Windows). No runtime or package install is required. The CI workflow produces these archives on version tags and manual runs.
- **npm.** Run `npm install -g soccer-go` with [Node.js](https://nodejs.org/) 22.22.2+, 24.15.0+ or 26+. This installs the `soccer-go` and `sgo` commands.

Get a free [football-data.org API key](https://www.football-data.org/client/register) and set it in your shell:

```sh
export SOCCER_GO_API_KEY=your_api_key
```

## Usage

Run `soccer-go` for interactive mode or pass a command. The examples use the short name `sgo`. If you installed the executable as `soccer-go`, use that name instead.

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

Use [Bun](https://bun.com/) 1.5.0.

```sh
bun install --frozen-lockfile
bun start --help
bun run check
bun test
bun run build
```

`bun run build` writes a standalone executable for this machine to `dist/`. Native builds use experimental AOT compilation and trimming. Use `--mode standard` for the larger fallback or `--target bun-linux-arm64` to cross-compile without AOT.

`bun run build --npm` bundles the same source into `dist/soccer-go.cjs`. This is the only program file in the npm package. When Node is available, the CLI tests compare it with the executable.

For quick iterations, use `bun test src --watch`. Run `bun bench/cli.ts` to compare build sizes and startup times.
