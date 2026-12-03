// Tests for the Space Exploration topic page:
// - clicking a tab selects it and shows its panel
// - the arrow keys move to the next and previous tab
// - the Wikipedia link opens in a new tab
import { test, expect } from '../../fixtures';

test.describe('Space Exploration', { tag: '@regression' }, () => {
  test('clicking a tab shows its panel', async ({ spaceExplorationPage }) => {
    await spaceExplorationPage.goto();

    await spaceExplorationPage.openTab('Fun Facts');

    // aria-selected is what screen readers announce; an axe scan can't check state after a click.
    await expect(spaceExplorationPage.funFactsTab).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(spaceExplorationPage.funFactsTabPanel).toBeVisible();
  });

  // Why we test the keyboard here: pressing the left/right arrow key on the keyboard
  // switches tab. Browsers don't do that for tabs by themselves: the app's own code
  // does it (webapp/js/app.js, the 'keydown' listener), so a change to that code can
  // break it. Links, buttons and form fields work with the keyboard without any app
  // code (the browser does it, and the browser's developers test that), so we don't
  // write keyboard tests for those. Rule: docs/architecture.md, "Keyboard and ARIA state".
  test('arrow keys move to the next and previous tab', async ({
    spaceExplorationPage,
  }) => {
    await spaceExplorationPage.goto();

    await spaceExplorationPage.openTab('Overview');

    await spaceExplorationPage.moveToNextTab();

    await expect(spaceExplorationPage.funFactsTabPanel).toBeVisible();

    await expect(spaceExplorationPage.funFactsTab).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await expect(spaceExplorationPage.funFactsTab).toBeFocused();

    await spaceExplorationPage.moveToPreviousTab();

    await expect(spaceExplorationPage.overviewTab).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(spaceExplorationPage.overviewTab).toBeFocused();

    await expect(spaceExplorationPage.overviewTabPanel).toBeVisible();
  });

  test('a resource link opens in a new tab', async ({
    spaceExplorationPage,
  }) => {
    await spaceExplorationPage.goto();

    await spaceExplorationPage.openTab('Resources');
    const wikipediaTab = await spaceExplorationPage.openWikipedia();
    // Only the part our link controls: Wikipedia may rewrite the rest (redirects).
    await expect(wikipediaTab).toHaveURL(
      /https:\/\/en\.wikipedia\.org\/wiki\/Space/,
    );
  });
});
