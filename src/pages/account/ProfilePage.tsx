import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthStore } from '@/stores/auth';
import { authService } from '@/services/authService';
import { passwordChangeSchema, profileSchema } from '@/lib/validations';
import { errorMessage } from '@/lib/errors';
import { toast } from '@/stores/toast';
import { Input } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';

type ProfileValues = z.infer<typeof profileSchema>;
type PasswordValues = z.infer<typeof passwordChangeSchema>;

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? '', phone: user?.phone ?? '' },
  });

  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: { currentPassword: '', password: '', confirmPassword: '' },
  });

  const saveProfile = async (values: ProfileValues) => {
    if (!user) return;
    setProfileError('');
    try {
      const updated = await authService.updateProfile(user.id, values);
      setUser(updated);
      toast.success('Profile updated.');
    } catch (error) {
      setProfileError(errorMessage(error, 'We could not update your profile.'));
    }
  };

  const savePassword = async (values: PasswordValues) => {
    setPasswordError('');
    try {
      await authService.changePassword(values.currentPassword, values.password);
      passwordForm.reset();
      toast.success('Password updated.');
    } catch (error) {
      setPasswordError(errorMessage(error, 'We could not change your password.'));
    }
  };

  return (
    <div className="space-y-12">
      <section>
        <h2 className="font-display text-2xl">Profile</h2>
        <p className="mt-1 text-sm text-muted">The details we use for order updates and delivery.</p>
        <form onSubmit={profileForm.handleSubmit(saveProfile)} className="mt-6 max-w-lg space-y-5" noValidate>
          <Input label="Full name" {...profileForm.register('name')} error={profileForm.formState.errors.name?.message} required />
          <Input label="Phone" type="tel" {...profileForm.register('phone')} error={profileForm.formState.errors.phone?.message} />
          <div>
            <label className="field-label">Email</label>
            <p className="field bg-bone/60 text-muted">{user?.email}</p>
            <p className="mt-2 text-xs text-muted">Contact us if you need to change your email address.</p>
          </div>
          {profileError ? <p className="text-sm text-danger">{profileError}</p> : null}
          <Button type="submit" loading={profileForm.formState.isSubmitting}>
            Save changes
          </Button>
        </form>
      </section>

      <section className="border-t border-line pt-10">
        <h2 className="font-display text-2xl">Password</h2>
        <p className="mt-1 text-sm text-muted">Choose a strong password you do not use elsewhere.</p>
        <form onSubmit={passwordForm.handleSubmit(savePassword)} className="mt-6 max-w-lg space-y-5" noValidate>
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            {...passwordForm.register('currentPassword')}
            error={passwordForm.formState.errors.currentPassword?.message}
            required
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            {...passwordForm.register('password')}
            error={passwordForm.formState.errors.password?.message}
            required
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            {...passwordForm.register('confirmPassword')}
            error={passwordForm.formState.errors.confirmPassword?.message}
            required
          />
          {passwordError ? <p className="text-sm text-danger">{passwordError}</p> : null}
          <Button type="submit" variant="secondary" loading={passwordForm.formState.isSubmitting}>
            Update password
          </Button>
        </form>
      </section>
    </div>
  );
}
