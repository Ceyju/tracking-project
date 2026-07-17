import { AlertTriangle } from 'lucide-react';

export default function InputError({ message, className = '', ...props }) {
    return message ? <p {...props} role="alert" className={`flex items-start gap-2 border-l-4 border-failure pl-2 text-sm font-medium text-failure ${className}`}><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{message}</p> : null;
}
