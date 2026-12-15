import { LitElement, html, css, TemplateResult, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';
import '../icon';
import type { AvailableIcons } from '../icon/icon';

export type ToastVariant = 'primary' | 'error' | 'success' | 'warning' | 'info';

export type ToastDismissReason = 'close' | 'timeout';

export interface ToastProps {
  variant: ToastVariant;
  title: string;
  description: string;
  icon: AvailableIcons | '';
  dismissable: boolean;
  timeout: number;
}

const DEFAULT_ICONS: Record<ToastVariant, AvailableIcons> = {
  primary: 'info',
  info: 'info',
  success: 'circleCheck',
  warning: 'warning',
  error: 'error',
};

/**
 * A short-lived popup for a single message. Stacking and positioning are
 * left to the consumer.
 *
 * The timer pauses while the toast is hovered or focused.
 *
 * @fires toast-dismiss - detail: { reason: 'close' | 'timeout' }. Fired after
 * the exit animation, whether the user closed the toast or it timed out.
 */
export class Toast extends LitElement {
  @property({ type: String, reflect: true })
  variant: ToastVariant = 'primary';

  @property({ type: String })
  title = '';

  @property({ type: String })
  description = '';

  /** Overrides the variant's default icon. */
  @property({ type: String })
  icon: AvailableIcons | '' = '';

  @property({ type: Boolean })
  dismissable = true;

  /** Time in ms before the toast dismisses itself. `0` keeps it open until closed. */
  @property({ type: Number })
  timeout = 5000;

  @state() private _leaving = false;
  @state() private _dismissed = false;

  private _reason: ToastDismissReason = 'close';
  private _timerId: number | undefined;
  private _startedAt = 0;
  private _remaining = 0;
  private _hovered = false;
  private _focused = false;

  static override styles = css`
    :host {
      display: block;
      width: var(--th-toast-width, 360px);
      max-width: 100%;
      font-family: var(--font-family, 'Poppins', sans-serif);

      --bg: var(--th-color-primary-fill);
      --accent: var(--th-color-primary-outline);
    }

    :host([variant='error']) {
      --bg: var(--th-color-error-fill);
      --accent: var(--th-color-error-outline);
    }

    :host([variant='success']) {
      --bg: var(--th-color-success-fill);
      --accent: var(--th-color-success-outline);
    }

    :host([variant='warning']) {
      --bg: var(--th-color-warning-fill);
      --accent: var(--th-color-warning-outline);
      --text: var(--th-color-warning-text, var(--th-color-warning-outline));
    }

    :host([variant='info']) {
      --bg: var(--th-color-info-fill);
      --accent: var(--th-color-info-outline);
    }

    .toast {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      padding: 0.875rem 1rem;
      background: var(--bg);
      color: var(--accent);
      border: 1px solid var(--accent);
      border-left: 4px solid var(--accent);
      border-radius: 6px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
      font-size: 0.9375rem;
      line-height: 1.5;
      animation: toast-enter 0.2s ease-out;
      transition:
        opacity 0.15s ease,
        transform 0.15s ease;
    }

    .toast--leaving {
      opacity: 0;
      transform: translateX(8px);
    }

    @keyframes toast-enter {
      from {
        opacity: 0;
        transform: translateX(8px);
      }
    }

    .toast-icon {
      flex: none;
      display: inline-flex;
      font-size: 1.125rem;
      margin-top: 0.125rem;
    }

    .toast-body {
      color: var(--text, var(--accent));
      flex: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .toast-title {
      margin: 0;
      font-weight: 600;
    }

    .toast-description {
      margin: 0;
    }

    .toast-title + .toast-description {
      margin-top: 0.125rem;
    }

    .toast-close {
      flex: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.75rem;
      height: 1.75rem;
      margin: -0.25rem -0.375rem -0.25rem 0;
      padding: 0;
      color: var(--accent);
      background: transparent;
      border: 0;
      border-radius: 4px;
      cursor: pointer;
    }

    .toast-close:hover {
      background: color-mix(in srgb, var(--accent) 15%, transparent);
    }

    .toast-close:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 1px;
    }

    @media (prefers-reduced-motion: reduce) {
      .toast {
        animation: none;
        transition: none;
      }
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('mouseenter', this._onMouseEnter);
    this.addEventListener('mouseleave', this._onMouseLeave);
    this.addEventListener('focusin', this._onFocusIn);
    this.addEventListener('focusout', this._onFocusOut);
  }

  override disconnectedCallback(): void {
    this._clearTimer();
    this.removeEventListener('mouseenter', this._onMouseEnter);
    this.removeEventListener('mouseleave', this._onMouseLeave);
    this.removeEventListener('focusin', this._onFocusIn);
    this.removeEventListener('focusout', this._onFocusOut);
    super.disconnectedCallback();
  }

  override updated(changed: Map<string, unknown>): void {
    // Runs on first render too, so this also starts the initial timer.
    if (changed.has('timeout')) {
      this._clearTimer();
      this._remaining = this.timeout;
      this._resume();
    }
  }

  private _onMouseEnter = (): void => {
    this._hovered = true;
    this._pause();
  };

  private _onMouseLeave = (): void => {
    this._hovered = false;
    this._resume();
  };

  private _onFocusIn = (): void => {
    this._focused = true;
    this._pause();
  };

  private _onFocusOut = (): void => {
    this._focused = false;
    this._resume();
  };

  private _pause(): void {
    if (this._timerId === undefined) return;

    this._clearTimer();
    this._remaining -= Date.now() - this._startedAt;
  }

  private _resume(): void {
    if (this._timerId !== undefined || this._leaving || this._dismissed) return;
    if (this._hovered || this._focused || this.timeout <= 0) return;

    this._startedAt = Date.now();
    this._timerId = window.setTimeout(
      () => this._dismiss('timeout'),
      Math.max(this._remaining, 0),
    );
  }

  private _clearTimer(): void {
    window.clearTimeout(this._timerId);
    this._timerId = undefined;
  }

  private _dismiss(reason: ToastDismissReason): void {
    if (this._leaving || this._dismissed) return;

    this._clearTimer();
    this._reason = reason;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      this._finishDismiss();
    } else {
      this._leaving = true;
    }
  }

  private _handleTransitionEnd(e: TransitionEvent): void {
    if (this._leaving && e.propertyName === 'opacity') {
      this._finishDismiss();
    }
  }

  private _finishDismiss(): void {
    this._dismissed = true;
    this.dispatchEvent(
      new CustomEvent('toast-dismiss', {
        detail: { reason: this._reason },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _renderClose(): TemplateResult | typeof nothing {
    if (!this.dismissable) return nothing;

    return html`
      <button
        type="button"
        class="toast-close"
        part="close"
        aria-label="Dismiss"
        @click=${() => this._dismiss('close')}
      >
        <trailhand-icon name="x"></trailhand-icon>
      </button>
    `;
  }

  override render(): TemplateResult | typeof nothing {
    if (this._dismissed) return nothing;

    // Errors and warnings interrupt screen readers; everything else is polite.
    const role =
      this.variant === 'error' || this.variant === 'warning' ? 'alert' : 'status';

    return html`
      <div
        class="toast ${this._leaving ? 'toast--leaving' : ''}"
        part="toast"
        role=${role}
        @transitionend=${this._handleTransitionEnd}
      >
        <span class="toast-icon" part="icon">
          <trailhand-icon name=${this.icon || DEFAULT_ICONS[this.variant]}></trailhand-icon>
        </span>
        <div class="toast-body">
          ${this.title
            ? html`<p class="toast-title" part="title">${this.title}</p>`
            : nothing}
          ${this.description
            ? html`<p class="toast-description" part="description">${this.description}</p>`
            : nothing}
        </div>
        ${this._renderClose()}
      </div>
    `;
  }
}

customElements.define('trailhand-toast', Toast);
