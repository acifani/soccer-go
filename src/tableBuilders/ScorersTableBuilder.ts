import { styleText } from 'node:util'
import Table from 'cli-table3'
import Scorer, { IScorerJson } from '../models/Scorer'
import { BaseTableBuilder } from './BaseTableBuilder'

export class ScorersTableBuilder extends BaseTableBuilder<IScorerJson, Scorer> {
  public buildTableHeader(): Table.GenericTable<Table.HorizontalTableRow> {
    return new Table({
      head: [
        styleText('bold', '#'),
        styleText('bold', 'Player'),
        styleText('bold', 'Team'),
        styleText('bold', 'Goals'),
        styleText('bold', 'Assists'),
        styleText('bold', 'Penalties'),
        styleText('bold', 'Matches'),
      ],
      style: { border: [], head: [] },
    }) as Table.GenericTable<Table.HorizontalTableRow>
  }
}
