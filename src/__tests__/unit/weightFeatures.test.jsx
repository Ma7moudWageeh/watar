import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, screen, act } from '@testing-library/react';
import ErrorBoundary from '../../components/ErrorBoundary';
import { WeightTrendChart } from '../../components/WeightTrendChart';
import { WeightModal } from '../../features/clientProfile/components/WeightModal';
import { BodyProgressCard } from '../../features/clientProfile/components/BodyProgressCard';
import { SubscriptionModal } from '../../features/clientProfile/components/SubscriptionModal';
import { RenewModal } from '../../features/dashboard/components/RenewModal';
import { getTodayStr, formatDateDDMMYYYY } from '../../utils/dateFormat';

describe('ErrorBoundary', () => {
  it('renders clean recovery UI with Reload App button when a child throws', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Boom = () => {
      throw new Error('Test crash in WeightModal');
    };

    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    );

    expect(screen.getByText('Unexpected Screen Error')).toBeTruthy();
    expect(screen.getByText('Test crash in WeightModal')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Reload App/i })).toBeTruthy();
    spy.mockRestore();
  });
});

describe('WeightModal', () => {
  const client = { id: 7, name: 'Test Athlete', weight_kg: 80 };

  it('validates invalid weight inline and does not close modal', async () => {
    const onSave = vi.fn();
    const onClose = vi.fn();
    render(<WeightModal client={client} onSave={onSave} onClose={onClose} />);

    const weightInput = screen.getByPlaceholderText('e.g. 82.5');
    fireEvent.change(weightInput, { target: { value: '-5' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Entry/i }));
    });

    expect(screen.getByText(/Please enter a valid positive weight/i)).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('submits decimal weight with recorded_at payload and closes on success', async () => {
    const onSave = vi.fn().mockResolvedValue({ success: true });
    const onClose = vi.fn();
    render(<WeightModal client={client} onSave={onSave} onClose={onClose} />);

    const weightInput = screen.getByPlaceholderText('e.g. 82.5');
    const notesInput = screen.getByPlaceholderText(/Body fat %/i);

    fireEvent.change(weightInput, { target: { value: '82.5' } });
    fireEvent.change(notesInput, { target: { value: 'Morning check-in' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Entry/i }));
    });

    expect(onSave).toHaveBeenCalledWith({
      client_id: 7,
      weight_kg: 82.5,
      recorded_at: getTodayStr(),
      notes: 'Morning check-in',
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows inline error if onSave throws an IPC error', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('DB write failed'));
    const onClose = vi.fn();
    render(<WeightModal client={client} onSave={onSave} onClose={onClose} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Entry/i }));
    });

    expect(screen.getByText('DB write failed')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('WeightTrendChart', () => {
  it('renders nothing for 0 entries', () => {
    const { container } = render(<WeightTrendChart entries={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders single-reading hint for 1 entry', () => {
    render(
      <WeightTrendChart entries={[{ id: 1, weight_kg: 82, logged_at: '2026-11-10' }]} />
    );
    expect(screen.getByText('Log one more weight entry to view the trend curve')).toBeTruthy();
  });

  it('sorts chronologically, handles flat lines without NaN, and shows tooltip on hover', () => {
    // Flat line first
    const { container: flatContainer } = render(
      <WeightTrendChart
        entries={[
          { id: 2, weight_kg: 80, logged_at: '2026-11-10' },
          { id: 1, weight_kg: 80, logged_at: '2026-11-01' },
        ]}
      />
    );
    const paths = flatContainer.querySelectorAll('svg[aria-label="Weight trend line chart"] path');
    expect(paths.length).toBe(2);
    paths.forEach((p) => {
      expect(p.getAttribute('d')).not.toContain('NaN');
    });
    expect(flatContainer.textContent).toContain('0.0 kg');

    // Descending trend passed in DESC order (newest first in array)
    render(
      <WeightTrendChart
        entries={[
          { id: 3, weight_kg: 78.5, logged_at: '2026-11-20' },
          { id: 2, weight_kg: 82.0, logged_at: '2026-11-01' },
        ]}
      />
    );
    expect(screen.getByText('-3.5 kg')).toBeTruthy();

    const firstDot = screen.getByRole('button', { name: /82 kg on 01\/11\/2026/i });
    fireEvent.mouseEnter(firstDot);
    expect(screen.getByText('82 kg')).toBeTruthy();
    expect(screen.getByText(formatDateDDMMYYYY('2026-11-01'))).toBeTruthy();
  });
});

describe('BodyProgressCard null safety', () => {
  it('handles null bodyProgress prop cleanly without crashing', () => {
    render(<BodyProgressCard bodyProgress={null} onOpenWeightModal={vi.fn()} onDeleteEntry={vi.fn()} />);
    expect(screen.getByText('No weight entries recorded yet.')).toBeTruthy();
  });
});

describe('Optional Weight During Subscription Renewal', () => {
  const packages = [{ id: 1, title: 'Monthly', duration_days: 30, default_price: 400 }];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('SubscriptionModal leaves weight optional and passes parsed currentWeight when filled', async () => {
    const onSave = vi.fn().mockResolvedValue({ success: true });
    render(
      <SubscriptionModal
        client={{ id: 5, weight_kg: 84 }}
        packages={packages}
        isRenew={true}
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    const weightInput = screen.getByPlaceholderText('Optional (Current: 84 kg)');
    expect(weightInput).toBeTruthy();

    // Blank submission passes null currentWeight
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ currentWeight: null }));

    // Filled submission passes numeric currentWeight
    fireEvent.change(weightInput, { target: { value: '81.5' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });
    expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ currentWeight: 81.5 }));
  });

  it('Dashboard RenewModal rejects negative weight and submits valid optional weight', async () => {
    const onSubmit = vi.fn().mockResolvedValue(null);
    render(
      <RenewModal
        renewClient={{ client_id: 9, client_name: 'Omar', weight_kg: 90 }}
        packages={packages}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    const weightInput = screen.getByPlaceholderText('Optional (Current: 90 kg)');
    fireEvent.change(weightInput, { target: { value: '-2' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });
    expect(screen.getByText(/Please enter a valid positive weight/i)).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(weightInput, { target: { value: '88.5' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ currentWeight: 88.5 }));
  });
});
