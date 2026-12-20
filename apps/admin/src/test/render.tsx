import { render as rtlRender } from '@testing-library/react';
import type { ReactElement } from 'react';

export * from '../components/ui';

type ScopedQueries = Pick<
  ReturnType<typeof rtlRender>,
  | 'getByRole'
  | 'getByLabelText'
  | 'getAllByRole'
  | 'getAllByLabelText'
  | 'queryByRole'
  | 'queryByLabelText'
  | 'queryAllByRole'
  | 'queryAllByLabelText'
  | 'findByRole'
  | 'findByLabelText'
  | 'findAllByRole'
  | 'findAllByLabelText'
>;

export function render(ui: ReactElement, options?: Parameters<typeof rtlRender>[1]): ScopedQueries {
  const {
    getByRole,
    getByLabelText,
    getAllByRole,
    getAllByLabelText,
    queryByRole,
    queryByLabelText,
    queryAllByRole,
    queryAllByLabelText,
    findByRole,
    findByLabelText,
    findAllByRole,
    findAllByLabelText,
  } = rtlRender(ui, options);

  return {
    getByRole,
    getByLabelText,
    getAllByRole,
    getAllByLabelText,
    queryByRole,
    queryByLabelText,
    queryAllByRole,
    queryAllByLabelText,
    findByRole,
    findByLabelText,
    findAllByRole,
    findAllByLabelText,
  };
}
