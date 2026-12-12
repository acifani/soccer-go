import { styleText } from 'node:util'
import Table from 'cli-table3'
import { IPlayerJson, Player } from '../models'
import { BaseTableBuilder } from './BaseTableBuilder'

export class PlayersTableBuilder extends BaseTableBuilder<IPlayerJson, Player> {
  public buildTableHeader(): Table.GenericTable<Table.HorizontalTableRow> {
    return new Table({
      head: [
        styleText('bold', 'Name'),
        styleText('bold', 'Position'),
        styleText('bold', 'Nationality'),
        styleText('bold', 'Date of Birth'),
      ],
      style: { border: [], head: [] },
    }) as Table.GenericTable<Table.HorizontalTableRow>
  }
}
