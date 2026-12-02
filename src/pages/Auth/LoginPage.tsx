import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Info, Sparkles } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import {
  clearAuthError,
  loginDemoUser,
  loginWithCredentials,
} from '../../app/slices/authSlice';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, authError } = useAppSelector((state) => state.auth);

  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'alex@northstardigital.io',
      password: 'demo-password',
    },
  });

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(fromPath, { replace: true });
    }
  }, [isAuthenticated, navigate, fromPath]);

  const onSubmit = (values: LoginFormValues) => {
    dispatch(loginWithCredentials(values));
  };

  const handleDemoLogin = () => {
    dispatch(loginDemoUser());
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2.5 font-semibold text-[#111827]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white text-sm font-bold">
              P
            </span>
            <span className="text-lg">PromptToInvoice</span>
          </Link>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#111827]">
            Sign in to your workspace
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Access your AI invoice generator, clients, and PDF exports
          </p>
        </div>

        <Card className="space-y-5">
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#EEF2FF] border border-indigo-100 text-xs text-[#3730A3]">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#4F46E5]" />
            <div>
              <p className="font-semibold">Frontend Demo Authentication</p>
              <p className="mt-0.5 text-[#4338CA]">
                Sessions are stored locally in your browser for demonstration only and do not
                represent production authentication.
              </p>
            </div>
          </div>

          <Button type="button" onClick={handleDemoLogin} className="w-full" size="lg">
            <Sparkles className="h-4 w-4" />
            Continue as Demo User (Alex Rivera)
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5E7EB]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-[#6B7280]">Or sign in with demo credentials</span>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password')}
            />
            <Button type="submit" variant="secondary" className="w-full">
              Sign in
            </Button>
          </form>
        </Card>

        <p className="text-center text-sm text-[#6B7280]">
          Don&apos;t have a demo account?{' '}
          <Link to="/register" className="font-medium text-[#4F46E5] hover:text-[#4338CA]">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
