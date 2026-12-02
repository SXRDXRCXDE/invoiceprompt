import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Info, Sparkles } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import {
  clearAuthError,
  loginDemoUser,
  registerDemoAccount,
} from '../../app/slices/authSlice';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { createId } from '../../utils/invoiceCalculations';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, authError } = useAppSelector((state) => state.auth);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const onSubmit = (values: RegisterFormValues) => {
    dispatch(
      registerDemoAccount({
        id: createId('usr'),
        name: values.name,
        email: values.email,
        password: values.password,
      })
    );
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
            Create your demo workspace
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Start turning prompts into structured invoices in seconds
          </p>
        </div>

        <Card className="space-y-5">
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#EEF2FF] border border-indigo-100 text-xs text-[#3730A3]">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#4F46E5]" />
            <div>
              <p className="font-semibold">Local Demo Account</p>
              <p className="mt-0.5 text-[#4338CA]">
                Registration creates a local browser demo profile only—no server account or payment
                method is created.
              </p>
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
              label="Full Name"
              placeholder="Alex Rivera"
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Work Email"
              type="email"
              placeholder="you@company.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              placeholder="Minimum 6 characters"
              error={errors.password?.message}
              {...register('password')}
            />
            <Button type="submit" className="w-full">
              Create demo account
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5E7EB]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-[#6B7280]">Or</span>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={() => dispatch(loginDemoUser())}
            className="w-full"
          >
            <Sparkles className="h-4 w-4 text-[#4F46E5]" />
            Continue as Demo User
          </Button>
        </Card>

        <p className="text-center text-sm text-[#6B7280]">
          Already have a demo account?{' '}
          <Link to="/login" className="font-medium text-[#4F46E5] hover:text-[#4338CA]">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
