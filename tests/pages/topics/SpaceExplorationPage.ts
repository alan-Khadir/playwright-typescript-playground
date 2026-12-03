// Page object for the Space Exploration topic (/html/dashboard.html?topic=Space%20Exploration):
// its widget is a tab list (Overview, Fun Facts, Quiz, Resources) with arrow-key control,
// and resource links that open in a new tab.
// Rules: docs/architecture.md, "Page objects". Walkthrough: docs/learning/walkthroughs.md#spaceexplorationpage
import type { Locator, Page } from '@playwright/test';
import { TopicLayout } from '../../components/TopicLayout';

export class SpaceExplorationPage {
  readonly layout: TopicLayout;
  readonly spaceExplorationTabs: Locator;
  readonly overviewTab: Locator;
  readonly funFactsTab: Locator;
  readonly overviewTabPanel: Locator;
  readonly funFactsTabPanel: Locator;
  readonly wikipediaLink: Locator;

  constructor(private readonly page: Page) {
    this.layout = new TopicLayout(page);
    this.spaceExplorationTabs = this.layout.widget.getByRole('tablist', {
      name: 'Space Exploration tabs',
    });
    this.funFactsTab = this.spaceExplorationTabs.getByRole('tab', {
      name: 'Fun Facts',
    });
    this.overviewTab = this.spaceExplorationTabs.getByRole('tab', {
      name: 'Overview',
    });
    this.funFactsTabPanel = this.layout.widget.getByRole('tabpanel', {
      name: 'Fun Facts',
    });
    this.overviewTabPanel = this.layout.widget.getByRole('tabpanel', {
      name: 'Overview',
    });
    this.wikipediaLink = this.layout.widget.getByRole('link', {
      name: 'Wikipedia: Space Exploration',
    });
  }

  async goto(): Promise<void> {
    await this.page.goto(
      `/html/dashboard.html?topic=${encodeURIComponent('Space Exploration')}`,
    );
  }

  async openTab(tabName: string): Promise<void> {
    await this.spaceExplorationTabs.getByRole('tab', { name: tabName }).click();
  }

  /** Keys go to whichever tab has focus, as on a real keyboard, so no locator. */
  async moveToNextTab(): Promise<void> {
    await this.page.keyboard.press('ArrowRight');
  }

  async moveToPreviousTab(): Promise<void> {
    await this.page.keyboard.press('ArrowLeft');
  }

  /** Starts waiting before the click so the new tab can't be missed; returns it for the spec to check. */
  async openWikipedia(): Promise<Page> {
    const popupPromise = this.page.waitForEvent('popup');
    await this.wikipediaLink.click();
    const popup = await popupPromise;
    return popup;
  }
}
