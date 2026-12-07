// Page object for the Human Body Wonders topic (/html/dashboard.html?topic=Human%20Body%20Wonders):
// its widget is a memory game. 8 face-down cards hold 4 pairs of facts, shuffled on each load.
// Finding all 4 pairs opens a win box (a <dialog> element in the page).
// Rules: docs/architecture.md, "Page objects". Walkthrough: docs/learning/walkthroughs.md#humanbodywonderspage
import type { Locator, Page } from '@playwright/test';
import { TopicLayout } from '../../components/TopicLayout';

export class HumanBodyWondersPage {
  readonly layout: TopicLayout;
  /** The 8 cards. They are plain <div>s with no role or label, so CSS is the only way to
   *  find them. Keyboard and screen-reader users can't play either: see the GitHub Issue (bug label). */
  readonly memoryCards: Locator;
  readonly winDialog: Locator;
  readonly winDialogCloseButton: Locator;
  readonly winDialogHeading: Locator;

  constructor(private readonly page: Page) {
    this.layout = new TopicLayout(page);
    this.memoryCards = this.layout.widget.locator('.memory-card');
    this.winDialog = this.layout.widget.getByRole('dialog');
    this.winDialogCloseButton = this.winDialog.getByRole('button', {
      name: 'Close',
    });
    this.winDialogHeading = this.winDialog.getByRole('heading', {
      name: 'You Win!',
    });
  }

  async goto(): Promise<void> {
    await this.page.goto(
      `/html/dashboard.html?topic=${encodeURIComponent('Human Body Wonders')}`,
    );
  }

  /** Clicks the first card, then a card with different text. Returns both, so the spec
   *  can check they turn over and then back. */
  async clickTwoMismatchedCards(): Promise<{
    firstCard: Locator;
    secondCard: Locator;
  }> {
    const firstCard = this.memoryCards.first();
    await firstCard.click();
    const firstCardText = await firstCard.locator('.card-back').innerText();

    const secondCard = this.memoryCards
      .filter({ hasNotText: firstCardText })
      .first();
    await secondCard.click();

    return { firstCard, secondCard };
  }

  /** Clicks both cards of each pair, found by a part of the fact they show. */
  async clickMatchingPairCards(...pairTexts: string[]): Promise<void> {
    for (const text of pairTexts) {
      const matchingCards = this.memoryCards.filter({ hasText: text });
      await matchingCards.nth(0).click();
      await matchingCards.nth(1).click();
    }
  }

  async closeDialog(): Promise<void> {
    await this.winDialogCloseButton.click();
  }
}
