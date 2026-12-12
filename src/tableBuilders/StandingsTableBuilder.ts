import { styleText } from 'node:util'
import Table from 'cli-table3'
import { IStandingJson, Standing } from '../models'
import { BaseTableBuilder } from './BaseTableBuilder'

export class StandingsTableBuilder extends BaseTableBuilder<IStandingJson, Standing> {
  public buildTableHeader(): Table.GenericTable<Table.HorizontalTableRow> {
    return new Table({
      head: [
        styleText('bold', '#'),
        styleText('bold', 'Club'),
        styleText('bold', 'MP'),
        styleText('bold', 'Pts'),
        styleText('bold', 'W'),
        styleText('bold', 'D'),
        styleText('bold', 'L'),
        styleText('bold', 'GF'),
        styleText('bold', 'GA'),
        styleText('bold', 'GD'),
        styleText('bold', 'Form'),
      ],
      style: { border: [], head: [] },
    }) as Table.GenericTable<Table.HorizontalTableRow>
  }
}
