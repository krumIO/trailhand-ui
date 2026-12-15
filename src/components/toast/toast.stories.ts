import type { Meta, StoryObj } from '@storybook/web-components';
import { html } from 'lit';
import './toast';
import '../button';
import { availableIcons } from '../icon/icon';
import type { ToastProps, ToastVariant } from './toast';

const meta: Meta<ToastProps> = {
  title: 'Components/Toast',
  component: 'trailhand-toast',
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'error', 'success', 'warning', 'info'],
      description: 'Sets the color, default icon and tone of the toast',
    },
    title: {
      control: 'text',
      description: 'Optional bold heading',
    },
    description: {
      control: 'text',
      description: 'Optional supporting text, shown below the title',
    },
    icon: {
      control: 'select',
      options: ['', ...availableIcons],
      description: "Overrides the variant's default icon",
    },
    dismissable: {
      control: 'boolean',
      description: 'Shows a close button',
    },
    timeout: {
      control: 'number',
      description:
        'Time in ms before the toast dismisses itself. `0` keeps it open until closed. Pauses on hover and focus. Fires `toast-dismiss` with `detail.reason` of `close` or `timeout`',
    },
  },
  // Static stories stay open so they don't vanish from the docs page.
  args: {
    variant: 'primary',
    title: 'Heads up',
    description: 'This is a short message to let you know something.',
    icon: '',
    dismissable: true,
    timeout: 0,
  },
  render: (args) => html`
    <div style="padding: 24px;">
      <trailhand-toast
        variant=${args.variant}
        title=${args.title}
        description=${args.description}
        icon=${args.icon}
        ?dismissable=${args.dismissable}
        timeout=${args.timeout}
      ></trailhand-toast>
    </div>
  `,
};

export default meta;
type Story = StoryObj<ToastProps>;

export const Default: Story = {};

export const Success: Story = {
  args: {
    variant: 'success',
    title: 'App deployed',
    description: 'my-app is running and ready for traffic.',
  },
};

export const Error: Story = {
  args: {
    variant: 'error',
    title: 'Deploy failed',
    description: 'The container exited with code 137. Check the logs for details.',
  },
};

export const Warning: Story = {
  args: {
    variant: 'warning',
    title: 'Low on resources',
    description: 'The namespace is close to its memory quota.',
  },
};

export const Info: Story = {
  args: {
    variant: 'info',
    title: 'Restage started',
    description: 'my-app is being rebuilt from source.',
  },
};

export const CustomIcon: Story = {
  args: {
    variant: 'success',
    title: 'Build finished',
    description: 'Uses the `rocket` icon instead of the success default.',
    icon: 'rocket',
  },
};

export const NotDismissable: Story = {
  args: {
    variant: 'info',
    title: 'No close button',
    description: 'Only goes away when its timeout runs out.',
    dismissable: false,
  },
};

export const TitleOnly: Story = {
  args: {
    variant: 'success',
    title: 'Saved',
    description: '',
  },
};

export const LongContent: Story = {
  args: {
    variant: 'error',
    title: 'Epinio request to /api/v1/namespaces/workspace/applications/my-app failed',
    description:
      'Internal error: failed to create deployment: admission webhook "validate.kyverno.svc" denied the request: resource Deployment/workspace/my-app was blocked due to the following policies: require-requests-limits.',
  },
};

/**
 * Shows how a consumer stacks toasts: a fixed column, newest on top,
 * removing each toast on `toast-dismiss`. Hover over a toast to pause its timer.
 */
export const Stacked: Story = {
  parameters: { controls: { disable: true } },
  render: () => {
    const samples: Array<{ variant: ToastVariant; title: string; description: string }> = [
      { variant: 'success', title: 'App deployed', description: 'my-app is running.' },
      { variant: 'error', title: 'Deploy failed', description: 'The build step exited with code 1.' },
      { variant: 'warning', title: 'Scaling down', description: 'Instances reduced to 1.' },
      { variant: 'info', title: 'Restage started', description: 'my-app is being rebuilt.' },
    ];
    let count = 0;

    const addToast = (e: Event) => {
      const stack = (e.target as HTMLElement)
        .closest('.demo')!
        .querySelector('.stack')!;
      const sample = samples[count++ % samples.length];
      const toast = document.createElement('trailhand-toast');

      toast.setAttribute('variant', sample.variant);
      toast.setAttribute('title', sample.title);
      toast.setAttribute('description', sample.description);
      toast.addEventListener('toast-dismiss', (ev) => {
        console.log('toast-dismiss', (ev as CustomEvent).detail);
        toast.remove();
      });
      stack.prepend(toast);
    };

    return html`
      <div class="demo" style="padding: 24px; min-height: 400px;">
        <trailhand-button @click=${addToast}>Show toast</trailhand-button>
        <div
          class="stack"
          style="position: fixed; top: 16px; right: 16px; display: flex; flex-direction: column; gap: 8px;"
        ></div>
      </div>
    `;
  },
};
