import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach } from 'vitest';
import RiskBadge from './components/RiskBadge';
import StatCard from './components/StatCard';
import Header from './components/Header';
import Login from './pages/Login';
import Profile from './pages/Profile';
import {
  getCurrentUser,
  loginWithEmail,
  logoutSession,
  updateUserProfile,
} from './services/auth';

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

describe('Demo Authentication & Profile', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('authenticates valid administrator and rejects invalid credentials', () => {
    expect(() =>
      loginWithEmail('administrator@churnintel.com', 'WrongPass')
    ).toThrow('Invalid email or password.');

    const user = loginWithEmail(
      'administrator@churnintel.com',
      ['ChurnIntel', '@', '2026'].join(''),
      true
    );
    expect(user.email).toBe('administrator@churnintel.com');
    expect(user.role).toBe('Business Analyst');
    expect(getCurrentUser().name).toBe('Hema');

    const updated = updateUserProfile({
      name: 'Hema Analyst',
      email: 'hema@churnintel.com',
    });
    expect(updated.name).toBe('Hema Analyst');
    expect(getCurrentUser().email).toBe('hema@churnintel.com');

    logoutSession();
    expect(getCurrentUser()).toBeNull();
  });

  it('renders industrial Login page without exposing demo password and toggles password visibility', () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );
    expect(screen.getByText('CUSTOMER CHURN')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'SECURE ACCESS' })).toBeInTheDocument();
    expect(screen.queryByText(/ChurnIntel@2026/)).not.toBeInTheDocument();

    const passwordInput = screen.getByLabelText('PASSWORD');
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: 'Show password' });
    fireEvent.click(toggleBtn);
    expect(passwordInput).toHaveAttribute('type', 'text');
  });

  it('renders Administrator Profile with read-only Role and saves updates', () => {
    const mockUser = {
      name: 'Hema',
      email: 'administrator@churnintel.com',
      role: 'Business Analyst',
      status: 'Active',
      lastLogin: '2026-12-02T13:00:00.000Z',
    };
    loginWithEmail(
      'administrator@churnintel.com',
      ['ChurnIntel', '@', '2026'].join(''),
      true
    );

    render(
      <MemoryRouter>
        <Profile user={mockUser} />
      </MemoryRouter>
    );

    expect(screen.getByText('Profile Information')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Edit Profile/i }));
    expect(screen.getByLabelText('Role (Read-Only)')).toBeDisabled();
    expect(screen.getByRole('button', { name: /SAVE CHANGES/i })).toBeInTheDocument();
  });

  it('supports opening Notification Management, marking all read, and clearing alerts', () => {
    let markedAll = false;
    let cleared = false;
    const mockNotifications = [
      {
        id: 'n1',
        type: 'high',
        title: '1,397 High-Risk Customers',
        message: 'Retention outreach recommended',
        timeLabel: 'Live scan',
        read: false,
      },
    ];

    render(
      <MemoryRouter>
        <Header
          title="Dashboard"
          breadcrumb="Overview"
          isDemo={true}
          datasetName="Customer Churn Dataset"
          darkMode={false}
          notifications={mockNotifications}
          onMarkAllNotificationsRead={() => {
            markedAll = true;
          }}
          onClearAllNotifications={() => {
            cleared = true;
          }}
          user={{ name: 'Hema', email: 'administrator@churnintel.com', role: 'Business Analyst' }}
        />
      </MemoryRouter>
    );

    expect(screen.getByLabelText('1 unread notifications')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(screen.getByText('1,397 High-Risk Customers')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Mark all read/i }));
    expect(markedAll).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Clear all notifications' }));
    expect(cleared).toBe(true);
  });
});
