/// <reference types="astro/client" />
import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Locale, ThemePref, ProfessionalCategory, AccountStatus, OrgRole } from '@pajarito/domain';
import type { T } from '@pajarito/domain/i18n';

export interface Viewer {
  id: string;
  email: string;
  displayName: string;
  category: ProfessionalCategory;
  status: AccountStatus;
  isAdmin: boolean;
  unread: number;
  organizationId: string | null;
  orgRole: OrgRole | null;
}

export interface Flash {
  type: 'success' | 'error' | 'info';
  key: string;
  params?: Record<string, string | number>;
}

declare global {
  namespace App {
    interface Locals {
      supabase: SupabaseClient;
      user: User | null;
      viewer: Viewer | null;
      locale: Locale;
      theme: ThemePref;
      t: T;
      flash: Flash | null;
      nonce: string;
    }
  }
}

interface ImportMetaEnv {
  readonly SUPABASE_URL: string;
  readonly SUPABASE_ANON_KEY: string;
  readonly SUPABASE_SERVICE_ROLE_KEY: string;
  readonly APP_URL: string;
  readonly MAIL_UI_URL?: string;
  readonly PAJARITO_ENV?: 'local' | 'pilot' | 'production';
}
