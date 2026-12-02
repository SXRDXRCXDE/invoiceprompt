import { useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, LogOut, RotateCcw, Sliders, Upload, User } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { clearPersistedState } from '../../app/persistence';
import { logout, updateUserProfile } from '../../app/slices/authSlice';
import {
  resetBusinessProfile,
  setBusinessLogo,
  updateBusinessProfile,
} from '../../app/slices/businessSlice';
import { resetClients } from '../../app/slices/clientsSlice';
import { resetInvoices } from '../../app/slices/invoicesSlice';
import {
  resetSettings,
  showToast,
  updatePreferences,
} from '../../app/slices/settingsSlice';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { cn } from '../../utils/cn';
import { createId } from '../../utils/invoiceCalculations';

const businessSchema = z.object({
  name: z.string().trim().min(2, 'Business name is required'),
  email: z.string().trim().email('Valid email is required'),
  address: z.string().trim(),
  phone: z.string().trim(),
  taxId: z.string().trim(),
});

const preferencesSchema = z.object({
  defaultCurrency: z.enum(['USD', 'EUR']),
  defaultPaymentTerms: z.string().trim().min(1, 'Default payment terms are required'),
  invoicePrefix: z.string().trim().min(1, 'Invoice prefix is required').max(12),
  nextInvoiceNumber: z.coerce.number().int().min(1, 'Must be at least 1'),
});

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  email: z.string().trim().email('Valid email is required'),
});

type SettingsTab = 'business' | 'preferences' | 'profile';

function readImageAsDataUrl(file: File, maxBytes = 512000): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > maxBytes) {
      reject(new Error('Image must be smaller than 500 KB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read selected file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function SettingsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const business = useAppSelector((state) => state.business.profile);
  const preferences = useAppSelector((state) => state.settings.preferences);
  const user = useAppSelector((state) => state.auth.user);
  const isDemoSession = useAppSelector((state) => state.auth.isDemoSession);

  const tabParam = searchParams.get('tab');
  const activeTab: SettingsTab =
    tabParam === 'preferences' || tabParam === 'profile' ? tabParam : 'business';

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const businessForm = useForm<z.infer<typeof businessSchema>>({
    resolver: zodResolver(businessSchema),
    defaultValues: {
      name: business.name,
      email: business.email,
      address: business.address,
      phone: business.phone,
      taxId: business.taxId,
    },
  });

  const preferencesForm = useForm<z.infer<typeof preferencesSchema>>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      defaultCurrency: preferences.defaultCurrency,
      defaultPaymentTerms: preferences.defaultPaymentTerms,
      invoicePrefix: preferences.invoicePrefix,
      nextInvoiceNumber: preferences.nextInvoiceNumber,
    },
  });

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
    },
  });

  useEffect(() => {
    businessForm.reset({
      name: business.name,
      email: business.email,
      address: business.address,
      phone: business.phone,
      taxId: business.taxId,
    });
  }, [business, businessForm]);

  useEffect(() => {
    preferencesForm.reset({
      defaultCurrency: preferences.defaultCurrency,
      defaultPaymentTerms: preferences.defaultPaymentTerms,
      invoicePrefix: preferences.invoicePrefix,
      nextInvoiceNumber: preferences.nextInvoiceNumber,
    });
  }, [preferences, preferencesForm]);

  useEffect(() => {
    if (user) {
      profileForm.reset({ name: user.name, email: user.email });
    }
  }, [user, profileForm]);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file);
      dispatch(setBusinessLogo(dataUrl));
      dispatch(
        showToast({ id: createId('toast'), type: 'success', message: 'Business logo updated.' })
      );
    } catch (err) {
      dispatch(
        showToast({
          id: createId('toast'),
          type: 'error',
          message: err instanceof Error ? err.message : 'Logo upload failed.',
        })
      );
    }
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file);
      dispatch(updateUserProfile({ avatar: dataUrl }));
      dispatch(
        showToast({ id: createId('toast'), type: 'success', message: 'Profile avatar updated.' })
      );
    } catch (err) {
      dispatch(
        showToast({
          id: createId('toast'),
          type: 'error',
          message: err instanceof Error ? err.message : 'Avatar upload failed.',
        })
      );
    }
  };

  const handleResetDemoData = () => {
    clearPersistedState();
    dispatch(resetInvoices());
    dispatch(resetClients());
    dispatch(resetBusinessProfile());
    dispatch(resetSettings());
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'info',
        message: 'Restored default PromptToInvoice demo data.',
      })
    );
  };

  const tabs: Array<{ id: SettingsTab; label: string; icon: typeof Building2 }> = [
    { id: 'business', label: 'Business Profile', icon: Building2 },
    { id: 'preferences', label: 'Preferences', icon: Sliders },
    { id: 'profile', label: 'User Profile', icon: User },
  ];

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-[#111827]">Settings</h2>
        <p className="text-xs text-[#6B7280]">
          Configure your business identity, invoice defaults, and user profile
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E7EB] pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSearchParams({ tab: tab.id })}
              className={cn(
                'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors',
                active
                  ? 'bg-[#4F46E5] text-white'
                  : 'bg-white text-[#6B7280] border border-[#E5E7EB] hover:text-[#111827]'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Business Profile Tab */}
      {activeTab === 'business' && (
        <Card className="space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-[#111827]">Business Logo</h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Displayed at the top of invoice previews and exported PDFs (max 500 KB).
            </p>
            <div className="mt-3 flex items-center gap-4">
              {business.logo ? (
                <img
                  src={business.logo}
                  alt="Business logo"
                  className="h-14 w-auto max-w-[160px] object-contain rounded-lg border border-[#E5E7EB] p-1.5 bg-white"
                />
              ) : (
                <div className="h-14 w-14 rounded-lg bg-[#F8FAFC] border border-dashed border-[#E5E7EB] flex items-center justify-center text-xs text-[#9CA3AF]">
                  Logo
                </div>
              )}

              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-2 h-8 px-3 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#111827] hover:bg-gray-50 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  Upload Logo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />
                </label>
                {business.logo && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => dispatch(setBusinessLogo(null))}
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          <form
            onSubmit={businessForm.handleSubmit((values) => {
              dispatch(updateBusinessProfile(values));
              dispatch(
                showToast({
                  id: createId('toast'),
                  type: 'success',
                  message: 'Business profile saved.',
                })
              );
            })}
            className="space-y-4 pt-4 border-t border-[#E5E7EB]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Business Name *"
                error={businessForm.formState.errors.name?.message}
                {...businessForm.register('name')}
              />
              <Input
                label="Billing Email *"
                type="email"
                error={businessForm.formState.errors.email?.message}
                {...businessForm.register('email')}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Phone"
                error={businessForm.formState.errors.phone?.message}
                {...businessForm.register('phone')}
              />
              <Input
                label="Tax ID / VAT Number"
                error={businessForm.formState.errors.taxId?.message}
                {...businessForm.register('taxId')}
              />
            </div>

            <Textarea
              label="Business Address"
              rows={2}
              error={businessForm.formState.errors.address?.message}
              {...businessForm.register('address')}
            />

            <div className="flex justify-end">
              <Button type="submit">Save Business Profile</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Preferences Tab */}
      {activeTab === 'preferences' && (
        <div className="space-y-6">
          <Card>
            <form
              onSubmit={preferencesForm.handleSubmit((values) => {
                dispatch(updatePreferences(values));
                dispatch(
                  showToast({
                    id: createId('toast'),
                    type: 'success',
                    message: 'Invoice preferences saved.',
                  })
                );
              })}
              className="space-y-4"
            >
              <h3 className="text-sm font-semibold text-[#111827]">Invoicing Defaults</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Default Currency"
                  options={[
                    { label: 'USD ($)', value: 'USD' },
                    { label: 'EUR (€)', value: 'EUR' },
                  ]}
                  error={preferencesForm.formState.errors.defaultCurrency?.message}
                  {...preferencesForm.register('defaultCurrency')}
                />
                <Input
                  label="Default Payment Terms"
                  placeholder="Net 30"
                  error={preferencesForm.formState.errors.defaultPaymentTerms?.message}
                  {...preferencesForm.register('defaultPaymentTerms')}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Invoice Numbering Prefix"
                  placeholder="INV-"
                  error={preferencesForm.formState.errors.invoicePrefix?.message}
                  {...preferencesForm.register('invoicePrefix')}
                />
                <Input
                  label="Next Invoice Sequence #"
                  type="number"
                  min={1}
                  error={preferencesForm.formState.errors.nextInvoiceNumber?.message}
                  {...preferencesForm.register('nextInvoiceNumber')}
                />
              </div>

              <div className="pt-2 flex justify-end">
                <Button type="submit">Save Preferences</Button>
              </div>
            </form>
          </Card>

          <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-[#111827]">Reset Demo Workspace</h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Restore the original sample invoices, clients, and business settings.
              </p>
            </div>
            <Button variant="secondary" onClick={() => setResetConfirmOpen(true)}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Data
            </Button>
          </Card>
        </div>
      )}

      {/* User Profile Tab */}
      {activeTab === 'profile' && (
        <Card className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-14 w-14 rounded-full object-cover border border-[#E5E7EB]"
                />
              ) : (
                <div className="h-14 w-14 rounded-full bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center text-base font-bold border border-indigo-200">
                  {(user?.name || 'AR')
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}

              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[#111827]">{user?.name}</p>
                  {isDemoSession && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#EEF2FF] text-[#4F46E5]">
                      Demo Session
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280]">{user?.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-2 h-8 px-3 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#111827] hover:bg-gray-50 cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                Change Avatar
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarUpload}
                  className="sr-only"
                />
              </label>
              {user?.avatar && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => dispatch(updateUserProfile({ avatar: null }))}
                >
                  Remove
                </Button>
              )}
            </div>
          </div>

          <form
            onSubmit={profileForm.handleSubmit((values) => {
              dispatch(updateUserProfile(values));
              dispatch(
                showToast({
                  id: createId('toast'),
                  type: 'success',
                  message: 'User profile updated.',
                })
              );
            })}
            className="space-y-4 pt-4 border-t border-[#E5E7EB]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                error={profileForm.formState.errors.name?.message}
                {...profileForm.register('name')}
              />
              <Input
                label="Email Address"
                type="email"
                error={profileForm.formState.errors.email?.message}
                {...profileForm.register('email')}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button
                variant="secondary"
                onClick={() => {
                  dispatch(logout());
                  navigate('/login');
                }}
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </Button>
              <Button type="submit">Save Profile</Button>
            </div>
          </form>
        </Card>
      )}

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleResetDemoData}
        title="Reset all demo data?"
        description="This clears local edits and restores the default sample invoices, clients, and business settings."
        confirmLabel="Reset Workspace"
      />
    </div>
  );
}
