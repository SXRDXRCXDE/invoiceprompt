import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Client } from '../../types';
import { createId } from '../../utils/invoiceCalculations';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Textarea } from '../ui/Textarea';

const clientSchema = z.object({
  name: z.string().trim().min(2, 'Contact name is required'),
  email: z.string().trim().email('Valid email is required'),
  company: z.string().trim().min(1, 'Company name is required'),
  address: z.string().trim(),
  country: z.string().trim(),
  phone: z.string().trim(),
  notes: z.string().trim(),
});

type ClientFormValues = z.infer<typeof clientSchema>;

export interface ClientFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialClient?: Client | null;
  onSave: (client: Client) => void;
}

export function ClientFormModal({
  isOpen,
  onClose,
  initialClient,
  onSave,
}: ClientFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: '',
      email: '',
      company: '',
      address: '',
      country: '',
      phone: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    if (initialClient) {
      reset({
        name: initialClient.name,
        email: initialClient.email,
        company: initialClient.company,
        address: initialClient.address,
        country: initialClient.country,
        phone: initialClient.phone,
        notes: initialClient.notes,
      });
    } else {
      reset({
        name: '',
        email: '',
        company: '',
        address: '',
        country: '',
        phone: '',
        notes: '',
      });
    }
  }, [isOpen, initialClient, reset]);

  const onSubmit = (values: ClientFormValues) => {
    const client: Client = {
      id: initialClient?.id ?? createId('cli'),
      name: values.name,
      email: values.email,
      company: values.company,
      address: values.address ?? '',
      country: values.country ?? '',
      phone: values.phone ?? '',
      notes: values.notes ?? '',
      createdAt: initialClient?.createdAt ?? new Date().toISOString(),
    };
    onSave(client);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialClient ? 'Edit Client' : 'Add New Client'}
      description="Store client billing details for faster invoicing."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Company Name *"
            placeholder="Acme Corp"
            error={errors.company?.message}
            {...register('company')}
          />
          <Input
            label="Contact Name *"
            placeholder="Elena Rostova"
            error={errors.name?.message}
            {...register('name')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Billing Email *"
            type="email"
            placeholder="ap@acmecorp.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Phone"
            placeholder="+1 (212) 555-0148"
            error={errors.phone?.message}
            {...register('phone')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Address"
            placeholder="350 Fifth Ave, New York, NY"
            error={errors.address?.message}
            {...register('address')}
          />
          <Input
            label="Country"
            placeholder="United States"
            error={errors.country?.message}
            {...register('country')}
          />
        </div>

        <Textarea
          label="Notes"
          rows={2}
          placeholder="Preferred billing terms, PO number instructions..."
          error={errors.notes?.message}
          {...register('notes')}
        />

        <div className="pt-3 border-t border-[#E5E7EB] flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{initialClient ? 'Save Changes' : 'Add Client'}</Button>
        </div>
      </form>
    </Modal>
  );
}
