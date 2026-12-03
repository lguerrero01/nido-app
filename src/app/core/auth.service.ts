import { computed, inject, Injectable, signal } from '@angular/core';
import type { Session } from '@supabase/supabase-js';

import type { Profile } from './models';
import { SupabaseService } from './supabase.service';

export interface RegisterData {
  role: 'regular' | 'socio';
  email: string;
  password: string;
  phone: string;
  address: string;
  username?: string; // usuario regular
  company_name?: string; // socio
  rif?: string; // socio: cédula / RIF
}

const throwIfError = ({ error }: { error: unknown }) => {
  if (error) throw error;
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly db = inject(SupabaseService).client;

  readonly session = signal<Session | null>(null);
  readonly profile = signal<Profile | null>(null);
  /** Membresía activa o admin (función SQL has_full_access, la misma que usa RLS). */
  readonly hasFullAccess = signal(false);

  readonly isLoggedIn = computed(() => !!this.session());
  readonly isAdmin = computed(() => this.profile()?.role === 'admin');

  private resolveReady!: () => void;
  /** Resuelve cuando se conocen la sesión inicial y los datos del usuario. */
  readonly ready = new Promise<void>((r) => (this.resolveReady = r));

  private readonly init = this.db.auth.onAuthStateChange((_event, session) => {
    const userChanged = session?.user.id !== this.session()?.user.id;
    this.session.set(session);
    if (!userChanged) return this.resolveReady(); // p. ej. TOKEN_REFRESHED
    // Fuera del callback para no bloquear el lock interno de supabase-js.
    setTimeout(() => this.loadUserData(session?.user.id).finally(() => this.resolveReady()));
  });

  private async loadUserData(uid: string | undefined): Promise<void> {
    if (!uid) {
      this.profile.set(null);
      this.hasFullAccess.set(false);
      return;
    }
    const [{ data: profile }, { data: access }] = await Promise.all([
      this.db.from('profiles').select('*').eq('id', uid).single(),
      this.db.rpc('has_full_access'),
    ]);
    this.profile.set(profile);
    this.hasFullAccess.set(!!access);
  }

  async signIn(email: string, password: string): Promise<void> {
    await this.db.auth.signInWithPassword({ email, password }).then(throwIfError);
  }

  async register({ email, password, ...meta }: RegisterData): Promise<void> {
    await this.db.auth.signUp({ email, password, options: { data: meta } }).then(throwIfError);
  }

  async signOut(): Promise<void> {
    await this.db.auth.signOut();
  }
}
