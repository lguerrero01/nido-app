import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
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
  private readonly router = inject(Router);
  private userDataLoaded = Promise.resolve();

  readonly session = signal<Session | null>(null);
  readonly profile = signal<Profile | null>(null);
  readonly suspensionNotice = signal(false);
  /** Prueba, membresía activa o admin (función SQL has_full_access). */
  readonly hasFullAccess = signal(false);
  private readonly remainingTrialDays = signal(0);
  readonly trialDays = this.remainingTrialDays.asReadonly();
  readonly trialLabel = computed(() => {
    const days = this.trialDays();
    if (!days) return '';
    return days === 1 ? 'Prueba gratis: te queda 1 día' : `Prueba gratis: te quedan ${days} días`;
  });
  private trialTimer?: ReturnType<typeof setTimeout>;

  readonly isLoggedIn = computed(() => !!this.session());
  readonly isAdmin = computed(() => this.profile()?.role === 'admin');

  private resolveReady!: () => void;
  /** Resuelve cuando se conocen la sesión inicial y los datos del usuario. */
  readonly ready = new Promise<void>((r) => (this.resolveReady = r));

  private readonly init = this.db.auth.onAuthStateChange((event, session) => {
    const userChanged = session?.user.id !== this.session()?.user.id;
    this.session.set(session);
    if (userChanged) {
      if (session) this.suspensionNotice.set(false);
      clearTimeout(this.trialTimer);
      this.remainingTrialDays.set(0);
      this.profile.set(null);
      this.hasFullAccess.set(false);
    } else if (event !== 'TOKEN_REFRESHED' && event !== 'INITIAL_SESSION' && event !== 'SIGNED_IN') {
      return;
    }
    if (!session) return this.resolveReady();
    const uid = session.user.id;
    // Fuera del callback para no bloquear el lock interno de supabase-js.
    this.userDataLoaded = new Promise<void>((resolve) => setTimeout(resolve))
      .then(() => this.loadUserData(uid))
      .finally(() => this.resolveReady());
  });

  private async loadUserData(uid: string): Promise<void> {
    if (this.session()?.user.id !== uid) return;
    const [{ data: profile }, { data: access }, { data: suspended }] = await Promise.all([
      this.db.from('profiles').select('*').eq('id', uid).single(),
      this.db.rpc('has_full_access'),
      this.db.rpc('is_suspended'),
    ]);
    if (this.session()?.user.id !== uid) return;
    if (suspended) {
      if (this.suspensionNotice()) return;
      this.suspensionNotice.set(true);
      await this.db.auth.signOut({ scope: 'local' });
      void this.router.navigateByUrl('/login');
      return;
    }
    this.profile.set(profile);
    this.hasFullAccess.set(!!access);
    clearTimeout(this.trialTimer);
    const trialEndsAt = Date.parse(profile?.trial_ends_at ?? '');
    if (trialEndsAt > Date.now()) this.updateTrialDays(uid, trialEndsAt);
    else this.remainingTrialDays.set(0);
  }

  private updateTrialDays(uid: string, endsAt: number): void {
    const day = 24 * 60 * 60 * 1000;
    const remaining = endsAt - Date.now();
    const days = Math.max(0, Math.ceil(remaining / day));
    this.remainingTrialDays.set(days);
    if (days > 0) {
      this.trialTimer = setTimeout(() => this.updateTrialDays(uid, endsAt), remaining - (days - 1) * day);
    } else {
      void this.loadUserData(uid);
    }
  }

  async signIn(email: string, password: string): Promise<void> {
    this.suspensionNotice.set(false);
    await this.db.auth.signInWithPassword({ email, password }).then(throwIfError);
    await this.userDataLoaded;
  }

  async updateUsername(username: string): Promise<void> {
    const uid = this.session()?.user.id;
    if (!uid) return;
    const { data } = await this.db
      .from('profiles')
      .update({ username })
      .eq('id', uid)
      .select('username')
      .single()
      .throwOnError();
    if (this.session()?.user.id === uid) {
      this.profile.update((profile) => profile && { ...profile, username: data.username });
    }
  }

  async refreshAccess(): Promise<void> {
    const uid = this.session()?.user.id;
    if (!uid) return;
    const { data, error } = await this.db.rpc('has_full_access');
    if (!error && this.session()?.user.id === uid) this.hasFullAccess.set(!!data);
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
