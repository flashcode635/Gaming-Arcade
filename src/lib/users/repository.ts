export interface LoginUser {
  /** Opaque account identifier to pass back to the repository. */
  id: string;
  username: string;
  salt?: string;
  passwordHash?: string;
  createdAt?: Date | string;
  balance?: number;
}

export interface NewUser {
  username: string;
  salt: string;
  passwordHash: string;
  balance: number;
  createdAt: Date;
  lastLoginAt: Date;
}

export interface UserRepository {
  usernameExists(username: string): Promise<boolean>;
  create(user: NewUser): Promise<'created' | 'username_taken'>;
  findForLogin(username: string): Promise<LoginUser | null>;
  recordLogin(id: string, at: Date): Promise<void>;
  /** Returns whether the user exists, even if the balance is already the same. */
  updateBalance(username: string, balance: number, at: Date): Promise<boolean>;
}
