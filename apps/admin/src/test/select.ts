import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

export async function chooseSelectOption(
  combobox: HTMLElement,
  optionName: string | RegExp
): Promise<void> {
  const user = userEvent.setup();
  await user.click(combobox);
  const option = await screen.findByRole('option', { name: optionName });
  await user.click(option);
}
