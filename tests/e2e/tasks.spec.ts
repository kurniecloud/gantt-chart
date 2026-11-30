import { expect, test, type Page } from '@playwright/test';

const tasks = (page: Page) => page.getByRole('list', { name: 'Tasks' });
const taskName = (page: Page, name: string) =>
  tasks(page).getByRole('button', { name, exact: true });
const dialog = (page: Page) => page.getByRole('dialog');

async function addTask(page: Page, name: string, parent?: string) {
  await page
    .getByRole('button', { name: parent ? `Add Subtask to ${parent}` : 'Add Task', exact: true })
    .click();
  await dialog(page).getByRole('textbox', { name: 'Task Name' }).fill(name);
  await dialog(page).getByRole('button', { name: 'Add', exact: true }).click();
  await expect(dialog(page)).toBeHidden();
}

test('first launch shows an empty, untitled project', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('textbox', { name: 'Project Title' })).toHaveValue(
    'Untitled Project',
  );
  await expect(page.getByRole('textbox', { name: 'Project Description' })).toHaveValue('');
  await expect(tasks(page).getByRole('listitem')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Add Task' })).toBeVisible();
});

test('builds a nested plan that survives a reload', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('textbox', { name: 'Project Title' }).fill('Website relaunch');
  await page.getByRole('textbox', { name: 'Project Description' }).fill('Q4 marketing site');
  await page.getByRole('textbox', { name: 'Project Description' }).press('Enter');

  await addTask(page, 'Website');
  await addTask(page, 'Design', 'Website');
  await addTask(page, 'Wireframes', 'Design');
  await addTask(page, 'Launch');

  const rows = tasks(page).getByRole('listitem');
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(2)).toHaveAttribute('aria-level', '3');

  await page.getByRole('button', { name: 'Collapse Design' }).click();
  await expect(taskName(page, 'Wireframes')).toBeHidden();

  await page.waitForTimeout(800); // autosave is debounced
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Project Title' })).toHaveValue(
    'Website relaunch',
  );
  await expect(page.getByRole('textbox', { name: 'Project Description' })).toHaveValue(
    'Q4 marketing site',
  );
  await expect(taskName(page, 'Design')).toBeVisible();
  await expect(taskName(page, 'Wireframes')).toBeHidden(); // still collapsed
});

test('deleting asks first, removes subtasks, and undo restores them', async ({ page }) => {
  await page.goto('./');
  await addTask(page, 'Website');
  await addTask(page, 'Design', 'Website');

  await page.getByRole('button', { name: 'Delete Website' }).click();
  await expect(dialog(page)).toContainText('All subtasks will be deleted.');
  await dialog(page).getByRole('button', { name: 'Delete' }).click();
  await expect(tasks(page).getByRole('listitem')).toHaveCount(1);

  await page.keyboard.press('ControlOrMeta+z');
  await expect(taskName(page, 'Website')).toBeVisible();
  await expect(taskName(page, 'Design')).toBeVisible();
});

test('weekends cannot be picked, and edits are saved', async ({ page }) => {
  await page.goto('./');
  await addTask(page, 'Build');
  await taskName(page, 'Build').click();
  await expect(dialog(page)).toHaveAccessibleName('Edit Task');

  await dialog(page)
    .getByRole('button', { name: /^Planned Start Date/ })
    .click();
  const disabledDays = dialog(page).locator('[data-day][data-disabled]');
  expect(await disabledDays.count()).toBeGreaterThanOrEqual(8); // every Sat & Sun shown
  for (const day of await disabledDays.all()) {
    const weekday = new Date(`${await day.getAttribute('data-day')}T12:00:00`).getDay();
    expect([0, 6]).toContain(weekday);
  }
  await dialog(page).locator('[data-day]:not([data-disabled]) button').first().click();
  await expect(dialog(page).getByRole('button', { name: /^Planned Start Date/ })).not.toContainText(
    'No Date',
  );

  await dialog(page).getByText('Urgent').click();
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(dialog(page)).toBeHidden();

  await taskName(page, 'Build').click();
  await expect(dialog(page).getByRole('radio', { name: 'Urgent' })).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
});

test('End Date stays disabled until its Start Date is set', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 10, 4, 10, 0)); // Wed 4 Nov 2026
  await page.goto('./');
  await page.getByRole('button', { name: 'Add Task', exact: true }).click();
  await dialog(page).getByRole('textbox', { name: 'Task Name' }).fill('Design');
  const start = dialog(page).getByRole('button', { name: /^Planned Start Date/ });
  const end = dialog(page).getByRole('button', { name: /^Planned End Date/ });
  const day = (iso: string) => dialog(page).locator(`[data-day="${iso}"] button`);

  for (const box of ['Planned', 'Actual']) {
    const boxEnd = dialog(page).getByRole('button', { name: new RegExp(`^${box} End Date`) });
    await expect(boxEnd).toBeDisabled();
    await expect(boxEnd).toHaveAccessibleDescription('Pick a start date first');
    await expect(boxEnd).toHaveCSS('cursor', 'not-allowed');
  }

  await start.click();
  await day('2026-11-04').click();
  await expect(end).toBeEnabled();
  await end.click();
  await day('2026-11-06').click();
  await expect(end).toHaveText(/Fri 6 Nov 2026/);

  // Clearing the start clears and disables the end again.
  await dialog(page).getByRole('button', { name: 'Clear Planned Start Date' }).click();
  await expect(end).toHaveText(/No Date/);
  await expect(end).toBeDisabled();

  await start.click();
  await day('2026-11-05').click();
  await end.click();
  await day('2026-11-09').click();
  await dialog(page).getByRole('button', { name: 'Add', exact: true }).click();
  await expect(
    page.getByRole('button', { name: /^Design: Thu 5 Nov 2026 – Mon 9 Nov 2026/ }),
  ).toBeVisible();
});

test('remarks are saved with the task and survive a reload', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Add Task', exact: true }).click();
  await dialog(page).getByRole('textbox', { name: 'Task Name' }).fill('Design');
  const remarks = dialog(page).getByRole('textbox', { name: 'Remarks' });
  const priority = (await dialog(page).getByRole('group', { name: 'Priority' }).boundingBox())!;
  expect((await remarks.boundingBox())!.y).toBeGreaterThan(priority.y + priority.height - 1);
  await expect(remarks).toHaveCSS('resize', 'vertical');
  await remarks.fill('Waiting on the quote\nThen start');
  await dialog(page).getByRole('button', { name: 'Add', exact: true }).click();
  await expect(dialog(page)).toBeHidden();

  await page.waitForTimeout(800); // autosave is debounced
  await page.reload();
  await taskName(page, 'Design').click();
  await expect(dialog(page).getByRole('textbox', { name: 'Remarks' })).toHaveValue(
    'Waiting on the quote\nThen start',
  );
});

test('owner sits above Is Blocked By, suggests used names and shows on the bar', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 10, 4, 10, 0));
  await page.goto('./');
  await page.getByRole('button', { name: 'Add Task', exact: true }).click();
  await dialog(page).getByRole('textbox', { name: 'Task Name' }).fill('Design');
  const owner = dialog(page).getByRole('combobox', { name: 'Owner' });
  const blockedBy = (await dialog(page)
    .getByRole('combobox', { name: 'Is Blocked By' })
    .boundingBox())!;
  const ownerBox = (await owner.boundingBox())!;
  expect(ownerBox.y + ownerBox.height).toBeLessThan(blockedBy.y);
  await owner.fill('Ana');
  await dialog(page)
    .getByRole('button', { name: /^Planned Start Date/ })
    .click();
  await dialog(page).locator('[data-day="2026-11-04"] button').click();
  await dialog(page).getByRole('button', { name: 'Add', exact: true }).click();
  await expect(dialog(page)).toBeHidden();

  // A second task is offered the name already used.
  await page.getByRole('button', { name: 'Add Task', exact: true }).click();
  const listId = await dialog(page).getByRole('combobox', { name: 'Owner' }).getAttribute('list');
  await expect(page.locator(`datalist[id="${listId}"] option`)).toHaveAttribute('value', 'Ana');
  await dialog(page).getByRole('button', { name: 'Cancel' }).click();

  const bar = page.getByRole('button', {
    name: /^Design: Wed 4 Nov 2026 · No Priority · Owner: Ana$/,
  });
  await expect(bar).toHaveAttribute('title', /Owner: Ana/);

  await page.waitForTimeout(800); // autosave is debounced
  await page.reload();
  await taskName(page, 'Design').click();
  await expect(dialog(page).getByRole('combobox', { name: 'Owner' })).toHaveValue('Ana');
});

test('copies a task with its subtasks and pastes it by menu and by shortcut', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 10, 4, 10, 0));
  await page.goto('./');
  await addTask(page, 'Test');
  await addTask(page, 'sub test 1', 'Test');
  await addTask(page, 'sub sub test', 'sub test 1');
  await addTask(page, 'Build');
  const scroller = page.getByTestId('workspace-scroller');
  const scrollLeft = await scroller.evaluate((el) => el.scrollLeft);
  const outline = () =>
    tasks(page)
      .locator('li[aria-level]')
      .evaluateAll((rows) =>
        rows.map(
          (row) =>
            `${row.querySelector('[data-task-name]')!.textContent}@${row.getAttribute('aria-level')}`,
        ),
      );
  const message = page.getByRole('status').filter({ hasText: /Copied|Pasted/ });

  // Right-click → Copy.
  await taskName(page, 'Test').click({ button: 'right' });
  const menu = page.getByRole('menu', { name: 'Test' });
  await expect(menu.getByRole('menuitem')).toHaveText([/^Copy/, /^Paste as Subtask/]);
  await expect(menu.getByRole('menuitem', { name: 'Paste as Subtask' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await menu.getByRole('menuitem', { name: 'Copy' }).click();
  await expect(menu).toBeHidden();
  await expect(message).toHaveText('Copied “Test” and 2 subtasks.');

  // Right-click → Paste as Subtask on another task.
  await taskName(page, 'Build').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Paste as Subtask' }).click();
  await expect(message).toHaveText('Pasted “Test” and 2 subtasks under “Build”.');
  expect(await outline()).toEqual([
    'Test@1',
    'sub test 1@2',
    'sub sub test@3',
    'Build@1',
    'Test@2',
    'sub test 1@3',
    'sub sub test@4',
  ]);

  // Hover + shortcut: copy one subtask, paste it on the "+" row.
  await taskName(page, 'sub sub test').first().hover();
  await page.keyboard.press('ControlOrMeta+c');
  await expect(message).toHaveText('Copied “sub sub test”.');
  await page.getByRole('button', { name: 'Add Task' }).hover();
  await page.keyboard.press('ControlOrMeta+v');
  await expect(message).toHaveText('Pasted “sub sub test” at the end of the list.');
  expect((await outline()).at(-1)).toBe('sub sub test@1');

  // One undo per paste; the timeline never moved sideways.
  await page.keyboard.press('ControlOrMeta+z');
  await page.keyboard.press('ControlOrMeta+z');
  expect(await outline()).toEqual(['Test@1', 'sub test 1@2', 'sub sub test@3', 'Build@1']);
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBe(scrollLeft);

  // On a phone the menu stays on screen and nothing scrolls sideways.
  await page.setViewportSize({ width: 375, height: 812 });
  await taskName(page, 'Build').click({ button: 'right' });
  const box = (await page.getByRole('menu').boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(375);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('copy and paste work right after adding a task, and in the space below the "+" row', async ({
  page,
}) => {
  await page.goto('./');
  const message = page.getByRole('status').filter({ hasText: /Copied|Pasted|Point/ });
  await addTask(page, 'Test');
  // Add "Build" from the "+" row and press the shortcut without moving the mouse: "Build" now
  // sits under the pointer, while focus went back to the "+" button.
  await page.getByRole('button', { name: 'Add Task' }).click();
  await dialog(page).getByRole('textbox', { name: 'Task Name' }).fill('Build');
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeHidden();
  await page.keyboard.press('ControlOrMeta+c');
  await expect(message).toHaveText('Copied “Build”.');

  // The empty space below the "+" row is the bottom area: right-click and shortcut paste there.
  const list = tasks(page);
  const box = (await list.boundingBox())!;
  const below = { x: box.x + 60, y: box.y + box.height + 120 };
  await page.mouse.click(below.x, below.y, { button: 'right' });
  await page
    .getByRole('menu', { name: 'Add Task' })
    .getByRole('menuitem', { name: 'Paste' })
    .click();
  await expect(message).toHaveText('Pasted “Build” at the end of the list.');
  await page.mouse.move(below.x, below.y + 40);
  await page.keyboard.press('ControlOrMeta+v');
  await expect(taskName(page, 'Build')).toHaveCount(3);
  await page.keyboard.press('ControlOrMeta+c');
  await expect(message).toHaveText('Point at a task to copy it.');
});
