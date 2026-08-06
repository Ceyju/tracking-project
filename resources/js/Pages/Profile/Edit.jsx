import { PageHeader, SectionCode } from "@/Components/Swiss";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head } from "@inertiajs/react";
import DeleteUserForm from "./Partials/DeleteUserForm";
import UpdatePasswordForm from "./Partials/UpdatePasswordForm";
import UpdateProfileInformationForm from "./Partials/UpdateProfileInformationForm";

export default function Edit() {
    return (
        <AuthenticatedLayout header="Profile" code="ADM/01">
            <Head title="Profile" />
            <PageHeader
                code="ADM/01 — ACCOUNT"
                title="Profile"
                description="Maintain administrator identity and account security."
                meta="Private settings"
            />
            <div className="grid lg:grid-cols-2">
                <section className="border-b-4 border-black p-5 sm:p-8 lg:border-b-0 lg:border-r-4">
                    <SectionCode>Identity</SectionCode>
                    <div className="mt-6 border-2 border-black p-5">
                        <UpdateProfileInformationForm />
                    </div>
                </section>
                <section className="p-5 sm:p-8">
                    <SectionCode>Security</SectionCode>
                    <div className="mt-6 border-2 border-black p-5">
                        <UpdatePasswordForm />
                    </div>
                    <div className="mt-6 border-2 border-failure p-5">
                        <DeleteUserForm />
                    </div>
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
