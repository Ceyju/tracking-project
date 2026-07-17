import { forwardRef, useImperativeHandle, useRef } from 'react';

export default forwardRef(function Checkbox({ className = '', ...props }, ref) {
    const localRef = useRef();
    useImperativeHandle(ref, () => ({ focus: () => localRef.current?.focus() }));
    return <input {...props} type="checkbox" className={`h-5 w-5 border-2 border-black text-signal focus:ring-0 focus:ring-offset-0 ${className}`} ref={localRef} />;
});
