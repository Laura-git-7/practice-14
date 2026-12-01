import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import App from '@/App';

afterEach(cleanup);

/**
 * AC6 render regression: clearing any time field must not crash the page.
 * The decision banner stays visible and shows "Enter all times as HH:MM."
 */
describe('App: invalid time input does not crash (AC6)', () => {
  const fields: Array<[string, RegExp]> = [
    ['Current time', /^Current time/],
    ['Start', /^Start/],
    ['End', /^End/],
  ];

  for (const [label, pattern] of fields) {
    it(`renders the validation message when the ${label} field is cleared`, () => {
      render(<App />);
      const field = screen.getByLabelText(pattern);
      fireEvent.change(field, { target: { value: '' } });

      expect(
        screen.getByText('Enter all times as HH:MM.')
      ).toBeTruthy();
      expect(
        screen.getByText('Unavailable — this interval cannot be booked right now.')
      ).toBeTruthy();
    });
  }

  it('recovers and shows a decision again once all fields are valid', () => {
    render(<App />);
    const current = screen.getByLabelText(/^Current time/);
    fireEvent.change(current, { target: { value: '' } });
    expect(screen.getByText('Enter all times as HH:MM.')).toBeTruthy();

    fireEvent.change(current, { target: { value: '13:00' } });
    expect(
      screen.getByText(/cannot be booked right now|can be booked/)
    ).toBeTruthy();
  });
});

/** Issue #3: the new 121-minute message is shown in the rendered UI, not only returned by validateInput. */
describe('App: 121-minute request shows the improved message (AC2, AC6)', () => {
  it('renders minutes over the limit and the suggested end time', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText(/^Current time/), { target: { value: '08:00' } });
    fireEvent.change(screen.getByLabelText(/^Start/), { target: { value: '20:00' } });
    fireEvent.change(screen.getByLabelText(/^End/), { target: { value: '22:01' } });

    expect(
      screen.getByText(
        'Requested duration is 121 min, which is 1 min over the 120-minute limit. Choose an end time no later than 22:00.'
      )
    ).toBeTruthy();
  });
});
