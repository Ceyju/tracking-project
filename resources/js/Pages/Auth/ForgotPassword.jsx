import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function ForgotPassword({ status, directResetEnabled = false }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('password.email'));
    };

    return (
        <GuestLayout>
            <Head title="Forgot Password" />

            <p className="font-mono text-[9px] font-bold uppercase tracking-[.18em] text-signal">
                AUTH / RECOVERY
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold uppercase tracking-wide text-gray-900">
                {directResetEnabled ? 'Set a new password' : 'Recover access'}
            </h1>
            <p className="mt-3 text-sm leading-6 text-gray-600">
                {directResetEnabled
                    ? 'Enter the account email and choose its new password. The change takes effect immediately.'
                    : 'Enter your email and we will send a secure password reset link.'}
            </p>

            {directResetEnabled && (
                <div className="mt-5 border-l-4 border-amber bg-amber/10 px-4 py-3">
                    <p className="font-mono text-[9px] font-bold uppercase tracking-wider">
                        Temporary local recovery
                    </p>
                    <p className="mt-1 text-xs leading-5 text-gray-700">
                        This direct reset is enabled only in local and testing environments.
                    </p>
                </div>
            )}

            {status && (
                <div className="mt-5 border-l-4 border-success bg-green-50 px-4 py-3 text-sm font-medium text-green-900">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="mt-6 space-y-5">
                <div>
                    <InputLabel htmlFor="email" value="Account email" />
                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        className="mt-1.5 block w-full"
                        autoComplete="username"
                        isFocused={true}
                        onChange={(e) => setData('email', e.target.value)}
                    />
                    <InputError message={errors.email} className="mt-1.5" />
                </div>

                {directResetEnabled && (
                    <>
                        <div>
                            <InputLabel htmlFor="password" value="New password" />
                            <TextInput
                                id="password"
                                type="password"
                                name="password"
                                value={data.password}
                                className="mt-1.5 block w-full"
                                autoComplete="new-password"
                                onChange={(e) => setData('password', e.target.value)}
                            />
                            <InputError message={errors.password} className="mt-1.5" />
                        </div>
                        <div>
                            <InputLabel htmlFor="password_confirmation" value="Confirm new password" />
                            <TextInput
                                id="password_confirmation"
                                type="password"
                                name="password_confirmation"
                                value={data.password_confirmation}
                                className="mt-1.5 block w-full"
                                autoComplete="new-password"
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                            />
                            <InputError message={errors.password_confirmation} className="mt-1.5" />
                        </div>
                    </>
                )}

                <PrimaryButton className="w-full" disabled={processing}>
                    {directResetEnabled ? 'Change password now' : 'Email password reset link'}
                </PrimaryButton>

                <p className="text-center text-sm text-gray-500">
                    Remembered it?{' '}
                    <Link href={route('login')} className="font-bold underline decoration-2 underline-offset-4 hover:text-signal">
                        Return to login
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}
