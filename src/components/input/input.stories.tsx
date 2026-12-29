import { Calendar, Eye, EyeOff, Mail, Search, User } from 'lucide-react';
import { type ReactElement, useRef, useState } from 'react';

import { Button } from '@/components/button';
import { Tooltip } from '@/components/tooltip';
import { useBlinkAttention } from '@/hooks/use-blink-attention';
import { cn } from '@/utils';

import type { Meta, StoryObj } from '@storybook/preact-vite';

import { Input, type InputProps } from './input';

type Story = StoryObj<InputProps>;

export default {
  title: 'Components/Input',
  component: Input,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    label: {
      control: 'text',
      description: 'Optional field label text',
    },
    description: {
      control: 'text',
      description: 'Optional helper text displayed below label',
    },
    placeholder: {
      control: 'text',
      description: 'Input placeholder text',
    },
    error: {
      control: 'text',
      description: 'Validation message that triggers error state when present',
    },
    errorLive: {
      control: 'boolean',
      description:
        'Announces error changes through a polite live region; disable when handling announcements elsewhere',
      table: { defaultValue: { summary: 'true' } },
    },
    disabled: {
      control: 'boolean',
      description: 'Prevents interaction and applies disabled styling',
    },
    readOnly: {
      control: 'boolean',
      description: 'Makes field non-editable with readonly styling',
    },
    processing: {
      control: 'boolean',
      description: 'Shows in-flight async state — animated border, shimmer overlay, progress cursor',
    },
    type: {
      control: 'select',
      options: ['text', 'password', 'email', 'number', 'tel', 'url', 'search'],
      description: 'Input type',
    },
    startAddon: {
      control: false,
      description: 'Optional prefix content (string or component)',
    },
    endAddon: {
      control: false,
      description: 'Optional suffix content (string or component)',
    },
  },
} satisfies Meta<InputProps>;

export const Default: Story = {
  name: 'Examples / Default',
  args: {
    placeholder: 'Enter text...',
  },
};

export const WithLabel: Story = {
  name: 'Examples / With Label',
  args: {
    label: 'Full Name',
    placeholder: 'Enter your full name',
  },
};

export const WithDescription: Story = {
  name: 'Examples / With Description',
  args: {
    label: 'Email Address',
    description: "We'll use this to send you important updates",
    placeholder: 'Enter your email',
    type: 'email',
  },
};

export const WithError: Story = {
  name: 'Examples / With Error',
  args: {
    label: 'Username',
    placeholder: 'Enter username',
    error: 'Username must be at least 3 characters long',
    value: 'ab',
  },
};

export const FormExample: Story = {
  name: 'Examples / Form',
  render: () => (
    <div className='w-96 space-y-6 p-4'>
      <h3 className='mb-4 text-lg font-medium'>User Registration</h3>

      <Input label='Full Name' description='Enter your first and last name' placeholder='John Doe' required />

      <Input
        label='Email Address'
        description="We'll use this for your account login"
        placeholder='john@example.com'
        type='email'
        startAddon={
          <Input.Addon>
            <Mail size={16} />
          </Input.Addon>
        }
        required
      />

      <Input
        label='Phone Number'
        description='Optional - for account recovery'
        placeholder='+1 (555) 123-4567'
        type='tel'
      />

      <Input label='Website' placeholder='mywebsite' startAddon='https://' endAddon='.com' />

      <Input
        label='Password'
        placeholder='Create a strong password'
        type='password'
        error='Password must be at least 8 characters long'
        startAddon={
          <Input.Addon>
            <User size={16} />
          </Input.Addon>
        }
        endAddon={
          <Input.Addon>
            <EyeOff size={16} />
          </Input.Addon>
        }
        required
      />
    </div>
  ),
};

export const States: Story = {
  name: 'States / All States',
  render: () => (
    <div className='w-80 space-y-6 p-4'>
      <div>
        <h3 className='mb-3 text-sm font-medium'>Default State</h3>
        <Input label='Default Input' placeholder='Enter text...' />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>With Value</h3>
        <Input label='Filled Input' value='Sample text content' />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>Error State</h3>
        <Input label='Invalid Input' placeholder='Enter valid data' error='This field is required' />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>Disabled State</h3>
        <Input label='Disabled Input' placeholder='Cannot interact' disabled />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>Read Only State</h3>
        <Input label='Read Only Input' value='This cannot be edited' readOnly />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>Processing State</h3>
        <Input label='Processing Input' value='Saving…' processing />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>Processing Overrides Error</h3>
        <Input label='Processing Wins' value='In flight' error='Error is hidden while processing' processing />
      </div>
    </div>
  ),
};

export const Disabled: Story = {
  name: 'States / Disabled',
  args: {
    label: 'Disabled Field',
    placeholder: 'Cannot edit this field',
    disabled: true,
  },
};

export const ReadOnly: Story = {
  name: 'States / Read-Only',
  args: {
    label: 'Read Only Field',
    value: 'This value cannot be changed',
    readOnly: true,
  },
};

export const Processing: Story = {
  name: 'States / Processing',
  args: {
    label: 'Processing Field',
    value: 'Saving…',
    processing: true,
  },
};

export const ReadOnlyStates: Story = {
  name: 'States / Read-Only with Addons',
  render: () => (
    <div className='w-96 space-y-6 p-4'>
      <div>
        <h3 className='mb-3 text-sm font-medium'>Read Only - No Addons</h3>
        <Input label='User ID' description='This identifier cannot be changed' value='USR-12345' readOnly />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>Read Only - Left Addon</h3>
        <Input
          label='System URL'
          description='This URL is automatically generated'
          startAddon='https://'
          value='app.example.com'
          readOnly
        />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>Read Only - Both Addons</h3>
        <Input
          label='Account Balance'
          description='Balance is updated automatically'
          startAddon='$'
          endAddon='USD'
          value='1,234.56'
          readOnly
        />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>Read Only - Icon Addons</h3>
        <Input
          label='Account Email'
          description='Email address from your profile settings'
          startAddon={
            <Input.Addon>
              <Mail size={16} />
            </Input.Addon>
          }
          endAddon={
            <Input.Addon>
              <User size={16} />
            </Input.Addon>
          }
          value='john.doe@company.com'
          readOnly
        />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>Read Only - Long Value</h3>
        <Input
          label='API Token'
          description='Generated token for API access'
          startAddon='Bearer'
          value='sk_live_51HyPQeGqQKOtaBDfWZYgDqwXNOGfvVcQ8GrT3kJwNbHvFjQ2rTcK8YzHwV9mN'
          readOnly
        />
      </div>
    </div>
  ),
};

export const ErrorStates: Story = {
  name: 'States / Error with Addons',
  render: () => (
    <div className='w-96 space-y-6 p-4'>
      <div>
        <h3 className='mb-3 text-sm font-medium'>Error - No Addons</h3>
        <Input
          label='Email Address'
          placeholder='Enter your email'
          type='email'
          value='invalid-email'
          error='Please enter a valid email address'
        />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>Error - Left Addon</h3>
        <Input
          label='Website URL'
          placeholder='example.com'
          startAddon='https://'
          value='invalid url'
          error='Please enter a valid domain name'
        />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>Error - Both Addons</h3>
        <Input
          label='Price Range'
          placeholder='100'
          startAddon='$'
          endAddon='USD'
          value='not-a-number'
          error='Please enter a valid numeric value'
        />
      </div>

      <div>
        <h3 className='mb-3 text-sm font-medium'>Error - Icon Addons</h3>
        <Input
          label='Search Query'
          placeholder='Search...'
          startAddon={
            <Input.Addon>
              <Search size={16} />
            </Input.Addon>
          }
          endAddon={
            <Input.Addon>
              <Calendar size={16} />
            </Input.Addon>
          }
          value='inv@lid characters!'
          error='Search query contains invalid characters'
        />
      </div>
    </div>
  ),
};

export const WithStringAddons: Story = {
  name: 'Features / String Addons',
  render: () => (
    <div className='w-80 space-y-6 p-4'>
      <div>
        <h3 className='mb-3 text-sm font-medium'>Start Addon</h3>
        <Input label='Website URL' placeholder='example.com' startAddon='https://' />
      </div>
      <div>
        <h3 className='mb-3 text-sm font-medium'>End Addon</h3>
        <Input label='Price' placeholder='0.00' endAddon='USD' type='number' />
      </div>
      <div>
        <h3 className='mb-3 text-sm font-medium'>Both Addons</h3>
        <Input label='Domain' placeholder='mysite' startAddon='https://' endAddon='.com' />
      </div>
    </div>
  ),
};

export const WithIconAddons: Story = {
  name: 'Features / Icon Addons',
  render: () => (
    <div className='w-80 space-y-6 p-4'>
      <div>
        <h3 className='mb-3 text-sm font-medium'>Search Field</h3>
        <Input
          label='Search'
          placeholder='Search users...'
          startAddon={
            <Input.Addon>
              <Search size={16} />
            </Input.Addon>
          }
        />
      </div>
      <div>
        <h3 className='mb-3 text-sm font-medium'>Email Input</h3>
        <Input
          label='Email'
          placeholder='Enter your email'
          type='email'
          startAddon={
            <Input.Addon>
              <Mail size={16} />
            </Input.Addon>
          }
        />
      </div>
      <div>
        <h3 className='mb-3 text-sm font-medium'>Password Input</h3>
        <Input
          label='Password'
          placeholder='Enter password'
          type='password'
          startAddon={
            <Input.Addon>
              <User size={16} />
            </Input.Addon>
          }
          endAddon={
            <Input.Addon>
              <Eye size={16} />
            </Input.Addon>
          }
        />
      </div>
    </div>
  ),
};

const MAX_LENGTH = 20;

export const CustomAddon: Story = {
  name: 'Features / Custom Addon',
  render: () => {
    const [value, setValue] = useState('');
    const length = value.length;
    const overLimit = length > MAX_LENGTH;

    return (
      <div className='w-96 space-y-6 p-4'>
        <Input
          label='Bio'
          description='Write a short bio for your profile'
          placeholder='Tell us about yourself...'
          value={value}
          onInput={e => setValue((e.target as HTMLInputElement).value)}
          error={overLimit ? `Bio must be ${MAX_LENGTH} characters or less` : undefined}
          endAddon={
            <Tooltip
              value={
                overLimit
                  ? `${length - MAX_LENGTH} characters over limit`
                  : `${MAX_LENGTH - length} characters remaining`
              }
              side='top'
              delay={300}
            >
              <div
                className={cn(
                  'text-subtle mr-4.5 flex cursor-default items-center text-sm tabular-nums',
                  overLimit && 'text-error',
                )}
              >
                {length}/{MAX_LENGTH}
              </div>
            </Tooltip>
          }
        />
      </div>
    );
  },
};

export const InputTypes: Story = {
  name: 'Features / Input Types',
  render: () => (
    <div className='w-80 space-y-6 p-4'>
      <Input label='Text' type='text' placeholder='Enter text' />
      <Input label='Email' type='email' placeholder='Enter email' />
      <Input label='Password' type='password' placeholder='Enter password' />
      <Input label='Number' type='number' placeholder='Enter number' />
      <Input label='Search' type='search' placeholder='Search...' />
      <Input label='URL' type='url' placeholder='https://example.com' />
      <Input label='Phone' type='tel' placeholder='+1 (555) 123-4567' />
    </div>
  ),
};

export const Interactive: Story = {
  name: 'Features / Interactive',
  args: {
    label: 'Sample Input',
    description: 'This is a sample input field',
    placeholder: 'Type something...',
    type: 'text',
    disabled: false,
    readOnly: false,
  },
};

function HighlightDemo(): ReactElement {
  const [trigger, setTrigger] = useState(0);
  const highlightRef = useRef<HTMLDivElement>(null);
  useBlinkAttention(highlightRef, trigger);

  return (
    <div className='flex flex-col gap-y-3 p-4'>
      <div className='text-subtle max-w-120 text-sm'>
        Click the button to scroll the field into view and pulse the attention ring. Trigger logic lives in
        <code className='bg-surface-primary mx-1 rounded-sm px-1 py-0.5'>useBlinkAttention</code>; the field wears the
        ring via the <code className='bg-surface-primary mx-1 rounded-sm px-1 py-0.5'>highlightRef</code> prop so the
        pulse stays around the input itself, not the label or error. Clicking faster than the 1.2s animation restarts
        the ring on every click.
      </div>
      <Button onClick={() => setTrigger(t => t + 1)}>Highlight field</Button>
      <div className='h-96' />
      <Input
        highlightRef={highlightRef}
        label='Find me'
        description='Label and error remain outside the blink ring'
        value='Scroll target'
        readOnly
      />
      <div className='h-96' />
    </div>
  );
}

export const Highlight: Story = {
  name: 'Features / Highlight',
  render: () => <HighlightDemo />,
};

export const NonLiveError: Story = {
  name: 'Behavior / Non-Live Error',
  parameters: {
    docs: {
      description: {
        story:
          'Set `errorLive={false}` when announcing errors elsewhere. The message remains visible and linked to the input through `aria-describedby`.',
      },
    },
  },
  args: {
    label: 'Username',
    defaultValue: 'ab',
    error: 'Username must be at least 3 characters long',
    errorLive: false,
  },
};
