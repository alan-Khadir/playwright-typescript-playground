// Tests for the Task Board (drag a task card between columns; the board is saved in localStorage):
// - a task dragged to another column leaves the old one, and is still in the new one after a reload
import { test, expect } from '../../fixtures';

test.describe('Learning Task Board', { tag: '@regression' }, () => {
  test('a task dragged to another column stays there after reload', async ({
    taskBoardPage,
  }) => {
    await taskBoardPage.goto();

    await expect(
      taskBoardPage.taskCardInColumn('Explore Deep Ocean', 'To Learn'),
    ).toBeVisible();

    await taskBoardPage.moveTask('Explore Deep Ocean', 'In Progress');

    await expect(
      taskBoardPage.taskCardInColumn('Explore Deep Ocean', 'To Learn'),
    ).toBeHidden();

    await expect(
      taskBoardPage.taskCardInColumn('Explore Deep Ocean', 'In Progress'),
    ).toBeVisible();

    await taskBoardPage.reload();

    await expect(
      taskBoardPage.taskCardInColumn('Explore Deep Ocean', 'In Progress'),
    ).toBeVisible();
  });
});
