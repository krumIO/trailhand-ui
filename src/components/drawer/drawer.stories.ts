import type { Meta, StoryObj } from '@storybook/web-components';
import { html, TemplateResult } from 'lit';
import './drawer';
import '../button';
import '../icon';
import type { Drawer, DrawerProps } from './drawer';

// Drawers are modal, so every story opens from a button instead of rendering
// open (an open drawer would block the docs page).
const openSibling = (e: Event) => {
  const drawer = (e.target as HTMLElement)
    .closest('.demo')!
    .querySelector('trailhand-drawer') as Drawer;
  drawer.open = true;
};

const closeParent = (e: Event) => {
  ((e.target as HTMLElement).closest('trailhand-drawer') as Drawer).open = false;
};

const demo = (
  args: Partial<DrawerProps>,
  content: TemplateResult,
  label = 'Open drawer',
) => html`
  <div class="demo" style="padding: 24px;">
    <trailhand-button @click=${openSibling}>${label}</trailhand-button>
    <trailhand-drawer
      side=${args.side ?? 'right'}
      title=${args.title ?? ''}
      description=${args.description ?? ''}
      ?dismissible=${args.dismissible ?? true}
      @drawer-open=${() => console.log('drawer-open')}
      @drawer-close=${() => console.log('drawer-close')}
    >
      ${content}
    </trailhand-drawer>
  </div>
`;

const meta: Meta<DrawerProps> = {
  title: 'Components/Drawer',
  component: 'trailhand-drawer',
  tags: ['autodocs'],
  argTypes: {
    side: {
      control: 'select',
      options: ['right', 'left', 'top', 'bottom'],
      description: 'Edge the drawer slides in from',
    },
    title: {
      control: 'text',
      description: 'Heading shown in the default header',
    },
    description: {
      control: 'text',
      description: 'Supporting text shown below the title',
    },
    dismissible: {
      control: 'boolean',
      description:
        'When true, Escape, a backdrop click and the close button close the drawer. Fires `drawer-open` and `drawer-close`',
    },
  },
  args: {
    side: 'right',
    title: 'Drawer title',
    description: 'Optional description of what this panel is for.',
    dismissible: true,
  },
  render: (args) =>
    demo(args, html`<p>Drawer body content goes here.</p>`),
};

export default meta;
type Story = StoryObj<DrawerProps>;

export const Default: Story = {};

export const Left: Story = {
  args: { side: 'left', title: 'Left drawer' },
};

export const Top: Story = {
  args: { side: 'top', title: 'Top drawer' },
};

export const Bottom: Story = {
  args: { side: 'bottom', title: 'Bottom drawer' },
};

export const WithFooter: Story = {
  args: { title: 'Edit settings', description: '' },
  render: (args) =>
    demo(
      args,
      html`
        <p>Footer content is pinned below the body.</p>
        <trailhand-button slot="footer" variant="secondary" @click=${closeParent}>
          Cancel
        </trailhand-button>
        <trailhand-button slot="footer" @click=${closeParent}>Save</trailhand-button>
      `,
    ),
};

export const NotDismissible: Story = {
  args: {
    title: 'Not dismissible',
    description: 'Escape and backdrop clicks do nothing. Use the footer button.',
    dismissible: false,
  },
  render: (args) =>
    demo(
      args,
      html`
        <p>The consumer decides when this closes.</p>
        <trailhand-button slot="footer" @click=${closeParent}>Done</trailhand-button>
      `,
    ),
};

export const CustomSize: Story = {
  args: { title: 'Wide drawer', description: 'Sized with --th-drawer-size: 640px.' },
  render: (args) => html`
    <div style="--th-drawer-size: 640px;">${demo(args, html`<p>Wider body.</p>`)}</div>
  `,
};

export const LongContent: Story = {
  args: { title: 'Scrolling body', description: 'The header and footer stay put.' },
  render: (args) =>
    demo(
      args,
      html`
        ${Array.from(
          { length: 40 },
          (_, i) => html`<p>Line ${i + 1} of body content.</p>`,
        )}
        <trailhand-button slot="footer" @click=${closeParent}>Close</trailhand-button>
      `,
    ),
};

/**
 * Roughly what the Epinio notification center will look like: a custom
 * header with "Mark all as read" and "Clear all" icon actions and a list of
 * notifications.
 */
export const NotificationCenter: Story = {
  parameters: { controls: { disable: true } },
  render: () => {
    const items = [
      { icon: 'error', color: 'var(--th-color-error-outline)', title: 'Deploy failed', message: 'my-app: build step exited with code 1.', age: '2m ago', unread: true },
      { icon: 'circleCheck', color: 'var(--th-color-success-outline)', title: 'App deployed', message: 'api-service is running.', age: '15m ago', unread: true },
      { icon: 'warning', color: 'var(--th-color-warning-outline)', title: 'Scaled down', message: 'worker reduced to 1 instance.', age: '1h ago', unread: false },
    ];

    return html`
      <div class="demo" style="padding: 24px;">
        <trailhand-button @click=${openSibling}>
          <trailhand-icon slot="icon-left" name="bell"></trailhand-icon>
          Notifications
        </trailhand-button>
        <trailhand-drawer>
          <div
            slot="header"
            style="display: flex; flex: 1; justify-content: space-between; align-items: center;"
          >
            <h2 style="margin: 0; font-size: 20px; font-weight: 500;">Notifications</h2>
            <div style="display: flex; gap: 12px; color: var(--th-color-primary, #0086ff);">
              <trailhand-icon name="envelopeOpen" title="Mark all as read" aria-label="Mark all as read" role="button"></trailhand-icon>
              <trailhand-icon name="trash" title="Clear all" aria-label="Clear all" role="button"></trailhand-icon>
            </div>
          </div>
          <ul style="list-style: none; margin: 0; padding: 0;">
            ${items.map(
              (n) => html`
                <li
                  style="display: flex; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--th-color-border, #d7d7d7);"
                >
                  <trailhand-icon name=${n.icon} style="color: ${n.color}; margin-top: 4px;"></trailhand-icon>
                  <div style="flex: 1;">
                    <div style="font-weight: ${n.unread ? 600 : 400}; color: var(--th-color-text-primary, #000);">
                      ${n.title}
                    </div>
                    <div>${n.message}</div>
                    <small>${n.age}</small>
                  </div>
                </li>
              `,
            )}
          </ul>
        </trailhand-drawer>
      </div>
    `;
  },
};
