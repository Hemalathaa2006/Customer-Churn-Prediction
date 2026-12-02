import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import RiskBadge from './components/RiskBadge';
import StatCard from './components/StatCard';

describe('UI Core Components', () => {
  it('renders RiskBadge for LOW, MEDIUM, and HIGH risk levels', () => {
    const { rerender } = render(<RiskBadge level="HIGH" />);
    expect(screen.getByText('HIGH')).toBeInTheDocument();

    rerender(<RiskBadge level="MEDIUM" />);
    expect(screen.getByText('MEDIUM')).toBeInTheDocument();

    rerender(<RiskBadge level="LOW" />);
    expect(screen.getByText('LOW')).toBeInTheDocument();
  });

  it('renders StatCard title, value, and subtitle', () => {
    render(
      <StatCard
        title="Total Customers"
        value="7,043"
        subtitle="Sample demo data"
      />
    );
    expect(screen.getByText('Total Customers')).toBeInTheDocument();
    expect(screen.getByText('7,043')).toBeInTheDocument();
    expect(screen.getByText('Sample demo data')).toBeInTheDocument();
  });
});
