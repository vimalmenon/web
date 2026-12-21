export { AuthContext } from './AuthContext.component';
export {
  AuthContextActionError,
  authContextFallback,
  AuthContextProvider,
  useAuthContext,
} from './AuthContext.service';

export type { IAuthContext, IAuthUser } from './AuthContext.service';

export { configureAmplify } from './AuthContext.setup';
