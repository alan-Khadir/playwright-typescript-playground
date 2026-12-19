// Page object for the Ancient Civilizations topic (/html/dashboard.html?topic=Ancient%20Civilizations):
// its widget is a fact table, 3 rows per page over 2 pages, sortable by the "#" and "Fact" columns.
// Rules: docs/architecture.md, "Page objects". Walkthrough: docs/learning/walkthroughs.md#ancientcivilizationspage
import type { Locator, Page } from '@playwright/test';
import { TopicLayout } from '../../components/TopicLayout';

export class AncientCivilizationsPage {
  readonly layout: TopicLayout;
  /** Its name becomes "Fact ▲" or "Fact ▼" once sorted, so we match "Fact" as part of the name. */
  readonly factColumnHeader: Locator;
  /** The fact text of each row on the current page. Cells have no column name, so CSS picks the 2nd cell. */
  readonly factCells: Locator;
  readonly nextButton: Locator;

  constructor(private readonly page: Page) {
    this.layout = new TopicLayout(page);
    this.factColumnHeader = this.layout.widget.getByRole('columnheader', {
      name: 'Fact',
    });
    this.factCells = this.layout.widget
      .getByRole('row')
      .locator('td:nth-child(2)');
    this.nextButton = this.layout.widget.getByRole('button', { name: 'Next' });
  }

  async goto(): Promise<void> {
    await this.page.goto(
      `/html/dashboard.html?topic=${encodeURIComponent('Ancient Civilizations')}`,
    );
  }

  /** First click sorts A to Z; clicking again flips to Z to A. */
  async sortByFact(): Promise<void> {
    await this.factColumnHeader.click();
  }

  async nextPage(): Promise<void> {
    await this.nextButton.click();
  }
}
