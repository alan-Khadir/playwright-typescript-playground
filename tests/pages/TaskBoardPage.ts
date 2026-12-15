// Page object for the Task Board (/html/taskboard.html): three columns (To Learn, In Progress, Mastered)
// holding task cards. A card is moved by dragging it onto another column. The app saves the board
// in localStorage, so a moved card stays in its new column after a reload.
// Rules: docs/architecture.md, "Page objects". Walkthrough: docs/learning/walkthroughs.md#taskboardpage
import type { Locator, Page } from '@playwright/test';

/** A column's name, as shown in its heading. A typo fails npm run typecheck. */
export type TaskBoardColumn = 'To Learn' | 'In Progress' | 'Mastered';

export class TaskBoardPage {
  readonly heading: Locator;
  /** All three columns. CSS class: columns have no role or label (Issue #27; docs/architecture.md, Locators). */
  private readonly taskColumn: Locator;
  /** Every task card in any column. CSS class: cards have no role or label (Issue #27). */
  private readonly taskCard: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Learning Task Board' });
    this.taskColumn = page.locator('.task-column');
    this.taskCard = this.taskColumn.locator('.task-card');
  }

  async goto(): Promise<void> {
    await this.page.goto('/html/taskboard.html');
  }

  /** Drags the task's card onto the given column. */
  async moveTask(taskName: string, column: TaskBoardColumn): Promise<void> {
    await this.taskCard
      .filter({ has: this.page.getByText(taskName, { exact: true }) })
      .dragTo(
        this.taskColumn.filter({
          has: this.page.getByRole('heading', { name: column }),
        }),
        // Drop near the column's top: its middle is below the window, and scrolling there
        // after the mouse press makes the browser drag a different card.
        { targetPosition: { x: 10, y: 20 } },
      );
  }

  /** One task's card, but only if it is inside the given column. Builds the locator; does no action. */
  taskCardInColumn(taskName: string, column: TaskBoardColumn): Locator {
    return this.taskColumn
      .filter({ has: this.page.getByRole('heading', { name: column }) })
      .locator('.task-card')
      .filter({ has: this.page.getByText(taskName, { exact: true }) });
  }

  async reload(): Promise<void> {
    await this.page.reload();
  }
}
