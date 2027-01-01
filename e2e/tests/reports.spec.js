// Reports and History in the browser: the brief's example ranges, one-decimal averages, empty
// states, the chart and its table view, pagination and the month filter.
import { expect, test } from '@playwright/test';
import {
  countDaysInclusive,
  formatDisplayDate,
  formatMonthLabel,
  formatRange,
  getReportRanges,
  monthOf,
} from '@sweety/shared';
import { DEMO, login, SEEDED_DAY, UNSEEDED_DAY } from './helpers.js';

const { monthToDate, monthly } = getReportRanges(SEEDED_DAY);
const seededMonth = monthOf(SEEDED_DAY);

test.beforeEach(async ({ page }) => {
  await login(page, DEMO);
});

test("shows the brief's example: the three reports for the 15th of a month", async ({ page }) => {
  await page.goto(`/reports?date=${SEEDED_DAY}`);
  const card = (title) =>
    page.getByRole('article').filter({ has: page.getByRole('heading', { name: title }) });

  await expect(card('Daily')).toContainText(formatDisplayDate(SEEDED_DAY));
  await expect(card('Month-to-date')).toContainText(formatRange(monthToDate.from, monthToDate.to));
  await expect(card('Monthly')).toContainText(formatRange(monthly.from, monthly.to));
  const slots = countDaysInclusive(monthly.from, monthly.to) * 4;
  await expect(card('Monthly')).toContainText(`0 of ${slots} logged`);
  await expect(card('Monthly')).toContainText(
    `No readings between ${formatRange(monthly.from, monthly.to, 'and')}.`,
  );

  // Average always with one decimal; the daily card lists its readings with their slots.
  await expect(card('Month-to-date').getByText(/^\d+\.\d$/)).toBeVisible();
  await expect(card('Daily').getByText('Morning (fasting)')).toBeVisible();
});

test('shows a friendly empty state for a day with nothing logged', async ({ page }) => {
  await page.goto(`/reports?date=${UNSEEDED_DAY}`);
  await expect(
    page.getByText(
      `Nothing logged on ${formatDisplayDate(UNSEEDED_DAY)} yet. Add your Morning (fasting) reading to start the day.`,
    ),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add reading' })).toBeVisible();
});

test('draws the month chart with a legend that focuses a slot and a table view', async ({
  page,
}) => {
  await page.goto(`/reports?date=${SEEDED_DAY}`);
  const figure = page.getByRole('figure', { name: `readings in ${formatMonthLabel(seededMonth)}` });
  await expect(figure).toBeVisible();

  const lunch = page.getByRole('button', { name: 'After lunch' });
  await lunch.click();
  await expect(lunch).toHaveAttribute('aria-pressed', 'true');

  await page.getByText('Show the readings as a table').click();
  const table = page.getByRole('table');
  await expect(table.getByRole('columnheader', { name: 'After dinner' })).toBeVisible();
  expect(await table.getByRole('row').count()).toBeGreaterThan(10);
});

test('pages through History and filters by month', async ({ page }) => {
  await page.goto('/history');
  await expect(page.getByText(/Page 1 of \d+, \d+ readings/)).toBeVisible();

  await page.getByRole('button', { name: 'Page 2' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText(/Page 2 of \d+/)).toBeVisible();

  await page.getByLabel('Month').selectOption({ label: formatMonthLabel(seededMonth) });
  await expect(page).toHaveURL(new RegExp(`month=${seededMonth}`));
  const [, mon, year] = formatDisplayDate(SEEDED_DAY).split(' ');
  const range = new RegExp(`^\\d{1,2} ${mon} to \\d{1,2} ${mon} ${year}$`);
  await expect(page.getByText(range)).toBeVisible();
});
