import { LitElement, html, css, TemplateResult, nothing } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import '../icon';

export type DrawerSide = 'right' | 'left' | 'top' | 'bottom';

export interface DrawerProps {
  open: boolean;
  side: DrawerSide;
  title: string;
  description: string;
  dismissible: boolean;
}

/**
 * A panel that slides in from an edge of the screen, over a backdrop.
 *
 * Set `open` to show it. When `dismissible`, Escape, a backdrop click and the
 * close button all set `open` back to false. Size it with `--th-drawer-size`
 * (width for left/right, height for top/bottom).
 *
 * @slot - Body content. Scrolls when it overflows.
 * @slot header - Replaces the default title and description.
 * @slot footer - Pinned below the body. Hidden when empty.
 *
 * @fires drawer-open - Fired when the drawer opens.
 * @fires drawer-close - Fired after the drawer has finished closing.
 */
export class Drawer extends LitElement {
  @property({ type: Boolean, reflect: true })
  open = false;

  @property({ type: String, reflect: true })
  side: DrawerSide = 'right';

  @property({ type: String })
  title = '';

  @property({ type: String })
  description = '';

  /** When false, only setting `open` from outside closes the drawer. */
  @property({ type: Boolean })
  dismissible = true;

  @query('dialog') private _dialog!: HTMLDialogElement;

  @state() private _closing = false;
  @state() private _hasFooter = false;

  private _opener: HTMLElement | null = null;

  static override styles = css`
    :host {
      display: contents;
      font-family: var(--font-family, 'Poppins', sans-serif);
      --_from: translateX(100%);
    }

    :host([side='left']) {
      --_from: translateX(-100%);
    }

    :host([side='top']) {
      --_from: translateY(-100%);
    }

    :host([side='bottom']) {
      --_from: translateY(100%);
    }

    dialog {
      position: fixed;
      margin: 0;
      padding: 0;
      border: none;
      max-width: 100vw;
      max-height: 100vh;
      background: var(--th-color-background, #ffffff);
      color: var(--th-color-text-primary, #000000);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
      animation: drawer-in 0.25s ease-out;
    }

    dialog[open] {
      display: flex;
      flex-direction: column;
    }

    :host([side='right']) dialog,
    :host([side='left']) dialog {
      top: 0;
      bottom: 0;
      height: 100%;
      width: var(--th-drawer-size, 400px);
    }

    :host([side='right']) dialog {
      left: auto;
      right: 0;
    }

    :host([side='left']) dialog {
      left: 0;
      right: auto;
    }

    :host([side='top']) dialog,
    :host([side='bottom']) dialog {
      left: 0;
      right: 0;
      width: 100%;
      height: var(--th-drawer-size, 40vh);
    }

    :host([side='top']) dialog {
      top: 0;
      bottom: auto;
    }

    :host([side='bottom']) dialog {
      top: auto;
      bottom: 0;
    }

    dialog::backdrop {
      background: rgba(0, 0, 0, 0.5);
      animation: backdrop-in 0.25s ease-out;
    }

    dialog.closing {
      animation: drawer-out 0.2s ease-in forwards;
    }

    dialog.closing::backdrop {
      animation: backdrop-out 0.2s ease-in forwards;
    }

    @keyframes drawer-in {
      from {
        transform: var(--_from);
      }
    }

    @keyframes drawer-out {
      to {
        transform: var(--_from);
      }
    }

    @keyframes backdrop-in {
      from {
        opacity: 0;
      }
    }

    @keyframes backdrop-out {
      to {
        opacity: 0;
      }
    }

    .drawer-header {
      flex: none;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding: 20px 24px;
      border-bottom: 1px solid var(--th-color-border, #d7d7d7);
    }

    .drawer-title {
      margin: 0;
      font-size: 20px;
      font-weight: 500;
    }

    .drawer-description {
      margin: 4px 0 0;
      font-size: 14px;
      color: var(--th-color-text-secondary, #666666);
    }

    .drawer-body {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 24px;
      color: var(--th-color-text-secondary, #666666);
    }

    .drawer-footer {
      flex: none;
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding: 16px 24px;
      border-top: 1px solid var(--th-color-border, #d7d7d7);
    }

    .drawer-footer--empty {
      display: none;
    }

    .close-button {
      flex: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      padding: 0;
      font-size: 18px;
      color: var(--th-color-text-secondary, #666666);
      background: none;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    }

    .close-button:hover {
      background: var(--th-color-background-hover, #eeeeee);
    }

    .close-button:focus-visible {
      outline: 2px solid var(--th-color-primary, #666666);
    }

    @media (prefers-reduced-motion: reduce) {
      dialog,
      dialog::backdrop,
      dialog.closing,
      dialog.closing::backdrop {
        animation: none;
      }
    }
  `;

  override updated(changed: Map<string, unknown>): void {
    if (!changed.has('open')) return;

    if (this.open) {
      this._closing = false;
      if (this._dialog.open) return; // reopened mid-close

      this._opener = document.activeElement as HTMLElement | null;
      this._dialog.showModal();
      this.dispatchEvent(new CustomEvent('drawer-open', { bubbles: true, composed: true }));
    } else if (this._dialog.open) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduceMotion) {
        this._finishClose();
      } else {
        this._closing = true;
      }
    }
  }

  override disconnectedCallback(): void {
    // Don't leave a modal dialog in the top layer.
    if (this._dialog?.open) this._dialog.close();
    super.disconnectedCallback();
  }

  private _requestClose(): void {
    if (this.dismissible) this.open = false;
  }

  private _finishClose(): void {
    this._closing = false;
    this._dialog.close();
    this.dispatchEvent(new CustomEvent('drawer-close', { bubbles: true, composed: true }));
    this._opener?.focus();
    this._opener = null;
  }

  private _handleAnimationEnd(e: AnimationEvent): void {
    if (this._closing && e.animationName === 'drawer-out') {
      this._finishClose();
    }
  }

  private _handleKeydown(e: KeyboardEvent): void {
    if (e.key !== 'Escape') return;

    // Handle Escape ourselves so the native cancel doesn't skip the exit animation.
    e.preventDefault();
    this._requestClose();
  }

  // The browser can still close the dialog without asking (e.g. a repeated
  // Escape). Keep `open` in sync when that happens.
  private _handleNativeClose(): void {
    if (this.open) {
      this.open = false;
      this.dispatchEvent(new CustomEvent('drawer-close', { bubbles: true, composed: true }));
      this._opener?.focus();
      this._opener = null;
    }
  }

  private _handleClick(e: MouseEvent): void {
    // The panel content fills the dialog, so a click on the dialog itself is the backdrop.
    if (e.composedPath()[0] === this._dialog) this._requestClose();
  }

  private _handleFooterSlotChange(e: Event): void {
    const slot = e.target as HTMLSlotElement;
    this._hasFooter = slot.assignedNodes({ flatten: true }).length > 0;
  }

  private _renderClose(): TemplateResult | typeof nothing {
    if (!this.dismissible) return nothing;

    return html`
      <button
        type="button"
        class="close-button"
        part="close"
        aria-label="Close"
        @click=${this._requestClose}
      >
        <trailhand-icon name="x"></trailhand-icon>
      </button>
    `;
  }

  override render(): TemplateResult {
    return html`
      <dialog
        class=${this._closing ? 'closing' : ''}
        part="dialog"
        aria-labelledby=${this.title ? 'drawer-title' : nothing}
        @click=${this._handleClick}
        @keydown=${this._handleKeydown}
        @close=${this._handleNativeClose}
        @animationend=${this._handleAnimationEnd}
      >
        <div class="drawer-header" part="header">
          <slot name="header">
            <div>
              ${this.title
                ? html`<h2 class="drawer-title" id="drawer-title">${this.title}</h2>`
                : nothing}
              ${this.description
                ? html`<p class="drawer-description">${this.description}</p>`
                : nothing}
            </div>
          </slot>
          ${this._renderClose()}
        </div>
        <div class="drawer-body" part="body">
          <slot></slot>
        </div>
        <div
          class="drawer-footer ${this._hasFooter ? '' : 'drawer-footer--empty'}"
          part="footer"
        >
          <slot name="footer" @slotchange=${this._handleFooterSlotChange}></slot>
        </div>
      </dialog>
    `;
  }
}

customElements.define('trailhand-drawer', Drawer);
