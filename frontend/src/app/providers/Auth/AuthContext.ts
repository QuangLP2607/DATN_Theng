import { createContext } from "react";

import type { User } from "@/interfaces/user";

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isSignedIn: boolean;
  isInitializing: boolean;

  login: (accessToken: string) => Promise<void>;
  logout: () => void;
  updateUser: (updatedUser: User) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);
