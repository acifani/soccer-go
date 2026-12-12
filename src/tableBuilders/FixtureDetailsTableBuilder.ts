import { styleText } from 'node:util'
import Table from 'cli-table3'
import { FixtureDetails } from '../models'
import { IFixtureJson } from '../models/Fixture'
import { BaseTableBuilder } from './BaseTableBuilder'

export class FixtureDetailsTableBuilder extends BaseTableBuilder<IFixtureJson, FixtureDetails> {
  public buildTableHeader(): Table.GenericTable<Table.HorizontalTableRow> {
    return new Table({
      head: [
        styleText('bold', 'Home - Away'),
        styleText('bold', 'Score'),
        styleText('bold', 'Status'),
        styleText('bold', 'Date'),
        styleText('bold', 'Stage'),
        styleText('bold', 'Referee'),
      ],
      style: { head: [], border: [] },
    }) as Table.GenericTable<Table.HorizontalTableRow>
  }
}
