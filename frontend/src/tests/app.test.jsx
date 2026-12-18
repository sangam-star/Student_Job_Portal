import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn().mockRejectedValue({ status: 401 }),
    post: vi.fn().mockResolvedValue({ data: { data: { user: { id: 1, role: 'student', full_name: 'Test' } } } }),
  },
}));

describe('Frontend Authentication & Form Validation Tests', () => {
  it('renders login page with demo quick-fill buttons and validates empty submission', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <LoginPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Sign in to SmartPortal/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Student' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recruiter' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Admin' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));
    expect(await screen.findByText(/Email is required/i)).toBeInTheDocument();
  });

  it('renders register page allowing only Student and Recruiter roles', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <RegisterPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Student' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recruiter' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Admin' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Recruiter' }));
    expect(screen.getByPlaceholderText(/Acme Tech/i)).toBeInTheDocument();
  });
});