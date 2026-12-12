import { styleText } from 'node:util'
import Table from 'cli-table3'
import { Fixture, IFixtureJson } from '../models'
import { BaseTableBuilder } from './BaseTableBuilder'

export class FixturesTableBuilder extends BaseTableBuilder<IFixtureJson, Fixture> {
  public buildTableHeader(): Table.GenericTable<Table.HorizontalTableRow> {
    return new Table({
      head: [
        styleText('bold', 'Home - Away'),
        styleText('bold', 'Score'),
        styleText('bold', 'Status'),
        styleText('bold', 'Date'),
        styleText('bold', 'Stage'),
      ],
      style: { head: [], border: [] },
    }) as Table.GenericTable<Table.HorizontalTableRow>
  }
}
