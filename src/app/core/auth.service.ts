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

const AUTH_ERRORS: Record<string, string> = {
  email_not_confirmed: 'Todavía no confirmaste tu correo. Revisa tu bandeja de entrada (o spam) y toca el enlace.',
  invalid_credentials: 'Correo o contraseña incorrectos.',
  user_already_exists: 'Ya existe una cuenta con ese correo. Ingresa con tu contraseña.',
  same_password: 'La nueva contraseña debe ser distinta de la anterior.',
  weak_password: 'La contraseña es muy débil. Usa al menos 8 caracteres.',
  over_email_send_rate_limit: 'Pediste demasiados correos. Espera unos minutos e intenta de nuevo.',
  otp_expired: 'El enlace venció o ya se usó. Pide uno nuevo.',
};

/** Mensaje en español para un error de Supabase Auth. */
export const authErrorMessage = (e: unknown, fallback = 'Algo salió mal. Intenta de nuevo.'): string =>
  AUTH_ERRORS[(e as { code?: string })?.code ?? ''] ?? fallback;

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

  async requestPasswordReset(email: string): Promise<void> {
    await this.db.auth
      .resetPasswordForEmail(email, { redirectTo: new URL('nueva-clave', document.baseURI).href })
      .then(throwIfError);
  }

  async updatePassword(password: string): Promise<void> {
    await this.db.auth.updateUser({ password }).then(throwIfError);
  }

  /**
   * Crea la cuenta. Devuelve false si hay que confirmar el correo antes de ingresar
   * (Supabase no abre sesión hasta que el usuario toca el enlace del mail).
   * `redirectPath`: ruta de la app a la que lleva ese enlace.
   */
  async register({ email, password, ...meta }: RegisterData, redirectPath: string): Promise<boolean> {
    const res = await this.db.auth.signUp({
      email,
      password,
      // URL absoluta: respeta el /nido-app/ de GitHub Pages.
      options: { data: meta, emailRedirectTo: new URL(redirectPath, document.baseURI).href },
    });
    throwIfError(res);
    return !!res.data.session;
  }

  async signOut(): Promise<void> {
    await this.db.auth.signOut();
  }
}
