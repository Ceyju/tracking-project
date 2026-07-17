import { Dialog, DialogPanel, Transition, TransitionChild } from '@headlessui/react';

export default function Modal({ children, show = false, maxWidth = '2xl', closeable = true, onClose = () => {} }) {
    const maxWidthClass = { sm: 'sm:max-w-sm', md: 'sm:max-w-md', lg: 'sm:max-w-lg', xl: 'sm:max-w-xl', '2xl': 'sm:max-w-2xl' }[maxWidth];
    return (
        <Transition show={show} leave="duration-150">
            <Dialog as="div" id="modal" className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-4 py-6" onClose={() => closeable && onClose()}>
                <TransitionChild enter="duration-150 ease-linear" enterFrom="opacity-0" enterTo="opacity-100" leave="duration-100 ease-linear" leaveFrom="opacity-100" leaveTo="opacity-0">
                    <div className="absolute inset-0 bg-black/70" />
                </TransitionChild>
                <TransitionChild enter="duration-200 ease-out" enterFrom="translate-y-4 opacity-0" enterTo="translate-y-0 opacity-100" leave="duration-150 ease-linear" leaveFrom="translate-y-0 opacity-100" leaveTo="translate-y-2 opacity-0">
                    <DialogPanel className={`relative mb-6 overflow-hidden border-4 border-black bg-white sm:mx-auto sm:w-full ${maxWidthClass}`}>
                        {children}
                    </DialogPanel>
                </TransitionChild>
            </Dialog>
        </Transition>
    );
}
