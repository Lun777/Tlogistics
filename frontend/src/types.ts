export type Role =
  | "admin"
  | "customer"
  | "manager"
  | "dispatcher"
  | "accountant"
  | "driver";

export interface UserData {
  full_name: string;
  phone: string;
  gender?: string | null;
  date_of_birth?: string | null;
  avatar_url?: string | null;
}

export interface User {
  id: number;
  email: string;
  role: Role;
  is_active: boolean;
  data?: UserData | null;
}
