import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  AdminContextActionError,
  adminContextDefaults,
} from '../src/context/AdminContext/AdminContext.service';
import {
  AuthContextActionError,
  authContextFallback,
} from '../src/context/AuthContext/AuthContext.service';

function captureError(invoke: () => void): unknown {
  try {
    invoke();
  } catch (error) {
    return error;
  }
  throw new Error('Expected the fallback action to throw');
}

describe('context fallback actions', () => {
  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    'setAlert',
    'setChannels',
    'setJobs',
    'setLoading',
    'setPrompts',
    'setSelectedChannel',
    'setVideos',
  ] as const)('warns and throws for AdminContext.%s', (action) => {
    const updater = jest.fn((): never => {
      throw new Error('Fallback setters must not run updaters');
    });
    const error = captureError(() => adminContextDefaults[action](updater));
    const message = `AdminContext.${action} was called outside an AdminContext provider. Wrap the tree in <AdminContext> to enable admin state updates.`;

    expect(error).toBeInstanceOf(AdminContextActionError);
    expect(error).toMatchObject({ action, message, name: 'AdminContextActionError' });
    expect(console.warn).toHaveBeenCalledWith(message);
    expect(updater).not.toHaveBeenCalled();
  });

  it.each(['signIn', 'signOut'] as const)('warns and throws for AuthContext.%s', (action) => {
    const error = captureError(authContextFallback[action]);
    const message = `AuthContext.${action} was called outside an AuthContext provider. Wrap the tree in <AuthContext> to enable authentication actions.`;

    expect(error).toBeInstanceOf(AuthContextActionError);
    expect(error).toMatchObject({ action, message, name: 'AuthContextActionError' });
    expect(console.warn).toHaveBeenCalledWith(message);
  });
});

it('preserves the auth fallback state', () => {
  expect(authContextFallback).toMatchObject({
    configured: false,
    idToken: null,
    loading: false,
    user: null,
  });
});

it.each(['AdminContext', 'AuthContext'])('%s does not use notImplemented', (context) => {
  const source = readFileSync(
    join(__dirname, '../src/context', context, `${context}.service.ts`),
    'utf8'
  );
  expect(source).not.toContain('notImplemented');
});
